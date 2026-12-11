package com.typingtrainer.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceException;
import org.hibernate.ConnectionReleaseMode;
import org.hibernate.engine.spi.SessionImplementor;
import org.hibernate.resource.jdbc.spi.LogicalConnectionImplementor;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaDialect;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionException;
import org.sqlite.SQLiteConfig.TransactionMode;
import org.sqlite.SQLiteConnection;

import java.sql.Connection;
import java.sql.SQLException;

/**
 * Coordinates SQLite BEGIN IMMEDIATE semantics safely with Spring's JpaTransactionManager
 * and xerial sqlite-jdbc.
 *
 * <p>sqlite-jdbc executes {@code BEGIN DEFERRED} or {@code BEGIN IMMEDIATE} inside
 * {@code Connection.setAutoCommit(false)} based on {@code SQLiteConnectionConfig.getTransactionMode()}.
 * Setting the mode before Hibernate opens the transaction avoids executing nested {@code BEGIN}
 * statements inside an active Hibernate transaction and avoids SQLITE_BUSY lock-upgrade deadlocks
 * on concurrent write transactions.
 */
@Configuration(proxyBeanMethods = false)
public class SqliteTransactionConfig {

    @Bean
    static BeanPostProcessor sqliteImmediateDialectPostProcessor() {
        SqliteImmediateJpaDialect sharedDialect = new SqliteImmediateJpaDialect();
        return new BeanPostProcessor() {
            @Override
            public Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
                if (bean instanceof LocalContainerEntityManagerFactoryBean emfb) {
                    emfb.setJpaDialect(sharedDialect);
                } else if (bean instanceof JpaTransactionManager jtm) {
                    jtm.setJpaDialect(sharedDialect);
                }
                return bean;
            }

            @Override
            public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
                if (bean instanceof JpaTransactionManager jtm && !(jtm.getJpaDialect() instanceof SqliteImmediateJpaDialect)) {
                    jtm.setJpaDialect(sharedDialect);
                }
                return bean;
            }
        };
    }

    static final class SqliteImmediateJpaDialect extends HibernateJpaDialect {

        @Override
        public Object beginTransaction(EntityManager entityManager, TransactionDefinition definition)
                throws PersistenceException, SQLException, TransactionException {
            SessionImplementor session = getSession(entityManager);
            LogicalConnectionImplementor logical = session.getJdbcCoordinator().getLogicalConnection();
            if (logical.getConnectionHandlingMode().getReleaseMode() == ConnectionReleaseMode.ON_CLOSE) {
                Connection physicalConn = logical.getPhysicalConnection();
                if (physicalConn != null
                        && physicalConn.getAutoCommit()
                        && physicalConn.isWrapperFor(SQLiteConnection.class)) {
                    SQLiteConnection sqliteConn = physicalConn.unwrap(SQLiteConnection.class);
                    TransactionMode mode = (definition != null && definition.isReadOnly())
                            ? TransactionMode.DEFERRED
                            : TransactionMode.IMMEDIATE;
                    sqliteConn.getConnectionConfig().setTransactionMode(mode);
                }
            }
            return super.beginTransaction(entityManager, definition);
        }
    }
}
