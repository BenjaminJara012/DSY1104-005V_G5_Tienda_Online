#!/bin/bash
set -e

# Validar contraseña de ms-tienda
if [[ ! "$TIENDA_DB_PASSWORD" =~ ^[a-zA-Z0-9._@!-]+$ ]]; then
    echo "Contraseña de ms-tienda inválida"
    exit 1
fi

# Crear usuario de ms-tienda
mysql -u root -p"$MYSQL_ROOT_PASSWORD" <<EOSQL
    CREATE USER IF NOT EXISTS 'tienda_user'@'%'
    IDENTIFIED BY '${TIENDA_DB_PASSWORD}';

    GRANT ALL PRIVILEGES ON tienda_db.*
    TO 'tienda_user'@'%';
EOSQL

# Crear usuario de ms-auth solamente si tiene contraseña
if [[ -n "$AUTH_DB_PASSWORD" ]]; then

    if [[ ! "$AUTH_DB_PASSWORD" =~ ^[a-zA-Z0-9._@!-]+$ ]]; then
        echo "Contraseña de ms-auth inválida"
        exit 1
    fi

    mysql -u root -p"$MYSQL_ROOT_PASSWORD" <<EOSQL
        CREATE USER IF NOT EXISTS 'auth_user'@'%'
        IDENTIFIED BY '${AUTH_DB_PASSWORD}';

        GRANT ALL PRIVILEGES ON auth_db.*
        TO 'auth_user'@'%';
EOSQL

else
    echo "Configuración de ms-auth pendiente"
fi