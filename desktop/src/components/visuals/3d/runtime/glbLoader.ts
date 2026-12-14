import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/examples/jsm/utils/SkeletonUtils.js';

interface GlTFJsonImage {
  uri?: string;
  mimeType?: string;
  bufferView?: number;
  name?: string;
}

interface GlTFJsonSampler {
  magFilter?: number;
  minFilter?: number;
  wrapS?: number;
  wrapT?: number;
}

interface GlTFJsonTexture {
  source?: number;
  sampler?: number;
  name?: string;
}

interface GlTFJsonRoot {
  images?: GlTFJsonImage[];
  samplers?: GlTFJsonSampler[];
  textures?: GlTFJsonTexture[];
}

interface MinimalGLTFParser {
  json: GlTFJsonRoot;
  associations: Map<THREE.Object3D | THREE.Material | THREE.Texture, Record<string, number>>;
  getDependency: (type: 'bufferView' | 'texture', index: number) => Promise<ArrayBuffer | THREE.Texture>;
  loadImageSource?: (sourceIndex: number, loader: unknown) => Promise<THREE.Texture>;
}

const GL_LINEAR = 9729;
const GL_NEAREST = 9728;
const GL_NEAREST_MIPMAP_NEAREST = 9984;
const GL_LINEAR_MIPMAP_NEAREST = 9985;
const GL_NEAREST_MIPMAP_LINEAR = 9986;
const GL_LINEAR_MIPMAP_LINEAR = 9987;
const GL_CLAMP_TO_EDGE = 33071;
const GL_MIRRORED_REPEAT = 33648;
const GL_REPEAT = 10497;

function mapMagFilter(filter?: number): THREE.MagnificationTextureFilter {
  return filter === GL_NEAREST ? THREE.NearestFilter : THREE.LinearFilter;
}

function mapMinFilter(filter?: number): THREE.MinificationTextureFilter {
  switch (filter) {
    case GL_NEAREST:
      return THREE.NearestFilter;
    case GL_LINEAR:
      return THREE.LinearFilter;
    case GL_NEAREST_MIPMAP_NEAREST:
      return THREE.NearestMipmapNearestFilter;
    case GL_LINEAR_MIPMAP_NEAREST:
      return THREE.LinearMipmapNearestFilter;
    case GL_NEAREST_MIPMAP_LINEAR:
      return THREE.NearestMipmapLinearFilter;
    case GL_LINEAR_MIPMAP_LINEAR:
    default:
      return THREE.LinearMipmapLinearFilter;
  }
}

function mapWrapping(wrap?: number): THREE.Wrapping {
  switch (wrap) {
    case GL_CLAMP_TO_EDGE:
      return THREE.ClampToEdgeWrapping;
    case GL_MIRRORED_REPEAT:
      return THREE.MirroredRepeatWrapping;
    case GL_REPEAT:
    default:
      return THREE.RepeatWrapping;
  }
}

function bufferToDataUri(bufferView: ArrayBuffer, mimeType: string): string {
  const bytes = new Uint8Array(bufferView);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

async function decodeEmbeddedBufferTexture(
  bufferView: ArrayBuffer,
  mimeType: string
): Promise<THREE.Texture> {
  if (typeof createImageBitmap === 'function') {
    const blob = new Blob([bufferView], { type: mimeType });
    const bitmap = await createImageBitmap(blob, {
      imageOrientation: 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });
    const texture = new THREE.Texture(bitmap);
    texture.needsUpdate = true;
    return texture;
  }

  // Fallback without blob: URLs so strict CSP img-src 'self' data: remains unbroken
  return await new Promise<THREE.Texture>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const texture = new THREE.Texture(img);
      texture.needsUpdate = true;
      resolve(texture);
    };
    img.onerror = () => {
      reject(new Error(`Failed to decode embedded ${mimeType} data-URI texture`));
    };
    img.src = bufferToDataUri(bufferView, mimeType);
  });
}

function createCspSafeTexturePlugin(parser: MinimalGLTFParser) {
  const textureCache = new Map<string, Promise<THREE.Texture>>();

  return {
    name: 'CSP_SAFE_EMBEDDED_IMAGE_BITMAP',
    loadTexture(textureIndex: number): Promise<THREE.Texture> | null {
      const textureDef = parser.json.textures?.[textureIndex];
      const sourceIndex = textureDef?.source;
      if (sourceIndex === undefined) {
        return null;
      }
      const sourceDef = parser.json.images?.[sourceIndex];
      if (!sourceDef || sourceDef.bufferView === undefined) {
        // External 'self' or data: URIs use standard same-origin loading
        return null;
      }

      const cacheKey = `${sourceDef.bufferView}:${textureDef?.sampler ?? 'default'}`;
      const existing = textureCache.get(cacheKey);
      if (existing) {
        return existing;
      }

      const mimeType = sourceDef.mimeType || 'image/png';
      const pending = parser
        .getDependency('bufferView', sourceDef.bufferView)
        .then((raw) => decodeEmbeddedBufferTexture(raw as ArrayBuffer, mimeType))
        .then((texture) => {
          const sampler =
            textureDef?.sampler !== undefined ? parser.json.samplers?.[textureDef.sampler] : undefined;
          texture.flipY = false;
          texture.name = textureDef?.name || sourceDef.name || `embedded-tex-${sourceIndex}`;
          texture.magFilter = mapMagFilter(sampler?.magFilter);
          texture.minFilter = mapMinFilter(sampler?.minFilter);
          texture.wrapS = mapWrapping(sampler?.wrapS);
          texture.wrapT = mapWrapping(sampler?.wrapT);
          texture.generateMipmaps =
            texture.minFilter !== THREE.NearestFilter && texture.minFilter !== THREE.LinearFilter;
          texture.userData.mimeType = mimeType;
          parser.associations.set(texture, { textures: textureIndex });
          return texture;
        });

      textureCache.set(cacheKey, pending);
      return pending;
    },
  };
}

const modelCache = new Map<string, Promise<GLTF>>();

export function resolveLocalModelUrl(filename: string): string {
  const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
  const cleanName = filename.replace(/^\/+/, '');
  return `${base}models/${cleanName}`;
}

export function createConfiguredGLTFLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.register((parser) => createCspSafeTexturePlugin(parser as unknown as MinimalGLTFParser));
  return loader;
}

/**
 * Loads a local bundled .glb asset via same-origin fetch ('self') without Draco, KTX2,
 * blob: object URLs, or WASM workers, preserving the strict Tauri CSP.
 */
export async function loadLocalGLB(filename: string): Promise<GLTF> {
  const url = resolveLocalModelUrl(filename);
  const cached = modelCache.get(url);
  if (cached) {
    return await cached;
  }

  const loader = createConfiguredGLTFLoader();
  const promise = (async () => {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) {
      throw new Error(`Failed to fetch local 3D model "${url}": HTTP ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return await loader.parseAsync(arrayBuffer, `${url.substring(0, url.lastIndexOf('/') + 1)}`);
  })().catch((err) => {
    modelCache.delete(url);
    throw err;
  });

  modelCache.set(url, promise);
  return await promise;
}

/**
 * Clones a cached GLTF scene safely (preserving SkinnedMesh skeleton bindings)
 * while isolating per-instance materials/transforms cleanly.
 */
export function instantiateClonedGLTFScene(gltf: GLTF): THREE.Group {
  const cloned = cloneSkinnedScene(gltf.scene);
  return cloned as THREE.Group;
}

export function disposeObject3DResources(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    const matOrList = mesh.material;
    if (Array.isArray(matOrList)) {
      matOrList.forEach((m) => materials.add(m));
    } else if (matOrList) {
      materials.add(matOrList);
    }
  });

  materials.forEach((material) => {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) {
        textures.add(value);
      }
    }
    material.dispose();
  });
  textures.forEach((tex) => tex.dispose());
  geometries.forEach((geo) => geo.dispose());
}

export async function clearLocalModelCache(): Promise<void> {
  const entries = Array.from(modelCache.values());
  modelCache.clear();
  await Promise.all(
    entries.map(async (p) => {
      try {
        const gltf = await p;
        disposeObject3DResources(gltf.scene);
      } catch {
        // Ignore rejected loads during cleanup
      }
    })
  );
}
