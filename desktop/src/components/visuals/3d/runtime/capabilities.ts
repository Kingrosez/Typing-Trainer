import type { WebGL2CapabilityReport } from '../types';

const SOFTWARE_RENDERER_PATTERNS = [
  /swiftshader/i,
  /microsoft basic render driver/i,
  /llvmpipe/i,
  /software rasterizer/i,
  /google swiftshader/i,
];

/**
 * Probes the current WebView2 / browser environment for WebGL 2 hardware acceleration.
 * Safely destroys the temporary probe context so no WebGL context slot leaks.
 */
export function detectWebGL2Capabilities(): WebGL2CapabilityReport {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return {
      supported: false,
      isSoftwareRenderer: false,
      vendor: '',
      renderer: '',
      maxTextureSize: 0,
      maxVertexUniformVectors: 0,
      reason: 'DOM environment unavailable',
    };
  }

  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGL2RenderingContext | null = null;

  try {
    canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;

    const getCtx = canvas.getContext as ((...args: unknown[]) => unknown) & { mock?: unknown };
    const isUnmockedJsdom =
      typeof navigator !== 'undefined' &&
      /jsdom/i.test(navigator.userAgent) &&
      typeof getCtx.mock === 'undefined';
    if (isUnmockedJsdom) {
      return {
        supported: false,
        isSoftwareRenderer: false,
        vendor: '',
        renderer: '',
        maxTextureSize: 0,
        maxVertexUniformVectors: 0,
        reason: 'WebGL 2 unavailable in headless jsdom environment',
      };
    }

    gl = canvas.getContext('webgl2', {
      antialias: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });

    if (!gl) {
      return {
        supported: false,
        isSoftwareRenderer: false,
        vendor: '',
        renderer: '',
        maxTextureSize: 0,
        maxVertexUniformVectors: 0,
        reason: 'WebGL 2 context creation returned null',
      };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) ?? '')
      : String(gl.getParameter(gl.VENDOR) ?? '');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '')
      : String(gl.getParameter(gl.RENDERER) ?? '');

    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0);
    const maxVertexUniformVectors = Number(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) ?? 0);
    const isSoftwareRenderer = SOFTWARE_RENDERER_PATTERNS.some((pattern) => pattern.test(renderer));

    return {
      supported: true,
      isSoftwareRenderer,
      vendor,
      renderer,
      maxTextureSize,
      maxVertexUniformVectors,
      reason: isSoftwareRenderer ? `Software WebGL renderer detected (${renderer})` : undefined,
    };
  } catch (err) {
    return {
      supported: false,
      isSoftwareRenderer: false,
      vendor: '',
      renderer: '',
      maxTextureSize: 0,
      maxVertexUniformVectors: 0,
      reason: err instanceof Error ? err.message : 'Unknown WebGL 2 probe failure',
    };
  } finally {
    try {
      const loseExt = gl?.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    } catch {
      // Ignore cleanup failures on synthetic test contexts
    }
    canvas = null;
    gl = null;
  }
}

export function shouldUseHardware3D(
  report: WebGL2CapabilityReport,
  requestedMode: 'auto' | '3d' | '2d'
): boolean {
  if (requestedMode === '2d') {
    return false;
  }
  if (!report.supported) {
    return false;
  }
  if (requestedMode === 'auto' && report.isSoftwareRenderer) {
    return false;
  }
  return true;
}
