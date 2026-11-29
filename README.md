# Registro de Ventas en Solana (PDAs)

Proyecto final del **Solana Engineering Track Advanced** de WayLearn.

- **Participante:** Carlo Alfonso Arce Costilla
- **Usuario de GitHub:** carloarcerandom-sudo
- **Ruta elegida:** Proyecto guiado con una mejora funcional
- **Red:** Solana Devnet (sin dinero real)

## Punto de partida (templates)

Este proyecto parte de los dos templates oficiales del curso:

- Programa en Rust/Anchor: [Registro-Ventas-Solana-PDA](https://github.com/WayLearnLatam/Registro-Ventas-Solana-PDA)
- Frontend: [Registro-Ventas-Solana-App](https://github.com/WayLearnLatam/Registro-Ventas-Solana-App)

La base guiada incluye crear registro, crear cliente, registrar venta, corregir importe, devolución y la **baja condicionada de cliente del día 5**. Este repositorio completa esa base y agrega una mejora funcional propia.

## Descripción y propósito

Aplicación que lleva el registro de ventas de un negocio directamente en la blockchain de Solana. Un **negocio** (Registro) tiene **clientes**, y cada cliente tiene **ventas**. Cada elemento vive en su propia cuenta, derivada con PDAs, de modo que la pertenencia queda garantizada por las semillas:

```
registro  <- ["registro", nombre_negocio, owner]
cliente   <- ["cliente",  registro, id_cliente]
venta     <- ["venta",    cliente,  sku]
```

Solo la autoridad (la wallet dueña del registro) puede modificar sus clientes y ventas.

## Program ID en Devnet

```
qfokjbqePx48kWC8x39eSuLYkqMtiiGZtD4kvwQqPZ6
```

[Ver el programa en Solana Explorer](https://explorer.solana.com/address/qfokjbqePx48kWC8x39eSuLYkqMtiiGZtD4kvwQqPZ6?cluster=devnet)

## Tecnologías

- Rust y Anchor (programa), desarrollado y desplegado desde Solana Playground
- Codama (generación del cliente JavaScript a partir del IDL)
- React, TypeScript y Vite (frontend)
- Phantom Wallet (firma de transacciones en Devnet)

## Instrucciones del programa

| Instrucción | Qué hace |
|---|---|
| `crear_registro` | Crea el negocio |
| `crear_cliente` | Da de alta un cliente (el programa asigna el id) |
| `registrar_venta` | Registra una venta de un cliente |
| `cambiar_monto` | Modifica el importe de una venta |
| `hacer_devolucion` | Elimina una venta y cierra su cuenta |
| `eliminar_cliente` | Baja condicionada del cliente (base del día 5) |

## Baja condicionada de cliente (base del día 5)

`eliminar_cliente` solo permite eliminar un cliente **sin ventas**. Si el cliente tiene ventas (`compras > 0`), el programa rechaza la operación con el error `ClienteConVentas` y la cuenta no se cierra. Si no tiene ventas, se cierra su cuenta (`close = owner`), se devuelve el depósito (rent) al dueño y se quita su dirección del vector `clientes` del registro.

También se integró en el frontend: se agregó la pestaña **Eliminar cliente** (`src/solana/acciones.ts` y `src/components/Registro.tsx`).

## Mejora funcional propia: validación de datos en Rust

**Qué se añadió.** Antes de escribir en la cadena, el programa valida los datos de entrada:

- El **nombre del cliente** no puede estar vacío ni contener solo espacios (error `NombreVacio`).
- El **importe** debe ser mayor que cero (error `MontoInvalido`).
- El **importe** no puede superar `MONTO_MAXIMO` = 1,000,000 (error `MontoExcedido`).

Se aplica en `crear_cliente`, `registrar_venta` y `cambiar_monto`, con `require!` (y una función auxiliar `validar_monto`) en `programa/lib.rs`. Si una validación falla, toda la transacción se revierte y no se crea ni se modifica ninguna cuenta.

**Cómo se comprueba.** Con tres casos de rechazo en `tests/playground/anchor.test.ts`, ejecutados en Solana Playground (pruebas 9, 10 y 11 de la tabla de abajo). Cada una verifica que la transacción falle con el código de error esperado.

## Estructura del repositorio

```
programa/lib.rs                      Programa en Rust (Anchor)
tests/playground/anchor.test.ts      Pruebas del programa (se ejecutan en Solana Playground)
tests/integracion-cliente.test.ts    Pruebas del frontend (npm test)
idl.json                             IDL exportado de Playground
clients/                             Cliente generado con Codama
src/                                 Frontend (React + TypeScript)
scripts/                             Herramientas del proyecto
```

## Instalación y ejecución

Requisitos: Node.js 22 y la extensión Phantom en modo Devnet.

```bash
npm install
npm run verificar
npm run dev
```

Abre <http://localhost:5173/>, conecta Phantom (Devnet) y usa el mismo nombre de negocio con el que creaste el registro.

> Nota para Windows: el CLI de Codama falla al cargar `codama.json` con rutas de Windows. Por eso se agregó `scripts/ejecutar-codama.mjs`, que genera el cliente llamando a Codama desde código, y `scripts/generar-cliente.mjs` lo invoca en lugar del CLI.

## Resultados de las pruebas

### Pruebas del programa (Solana Playground): 12 passing

| # | Prueba | Resultado | Transacción |
|---|---|---|---|
| 1 | Crear negocio | Correcto | [Ver](https://explorer.solana.com/tx/3JcrcKbLgJB8avrSjjVocNYRoj7h5u99yTXweNPwVJt9NwbWjEMBeviT3VhWpwm5YjPjz5z5tGWs1CSTiHL73Zsa?cluster=devnet) |
| 2 | Crear clientes | Correcto | [Cliente 1](https://explorer.solana.com/tx/Cu9ytUXjpzcmu7rrigXv8nbNVdABEjWTyocqGBB2r9wkoxtngVDEx6c8gRaLEJCG2hyTqAKxea1uJQKdv1NTm21?cluster=devnet) · [Cliente 2](https://explorer.solana.com/tx/5LcxQkuJksG67d9bhhQvm2c1yGRSdUUCEGXeytBc6BuzQicg6hBieWBDV4H9fpgBoV1x9jwpep3EVmXWRmKXmZC3?cluster=devnet) |
| 3 | Registrar venta | Correcto | [Ver](https://explorer.solana.com/tx/5ahKyRfEEdfsnXSn4yw9F26ntVbbdepzmFNm4WTJaBFAzBybnzG4iX8sKHiGYgjryDUxn2LxuSGJwztBu11qCtKD?cluster=devnet) |
| 4 | Consultar registro | Correcto | (lectura, sin transacción) |
| 5 | Modificar importe | Correcto | [Ver](https://explorer.solana.com/tx/MGSEvWSv2gpe5JawrA9GTZjLTCeS2cs7vmFxDEyDdBr1VDjJCZQBVihEeKeoHgnwRqgbrfp6YEpaytGh9HfDrDe?cluster=devnet) |
| 6 | Eliminar cliente con ventas | Rechazado (`ClienteConVentas`) | (rechazada en la simulación) |
| 7 | Devolver venta | Correcto | [Ver](https://explorer.solana.com/tx/4VQ6fXHgAwAWdvrJCKph8bW9uwLgGw4FW2MX6ZeptUnJLQBs3HXGBaskWPjoenQDZkwcXE8X5QDHKnYdSpqHBFre?cluster=devnet) |
| 8 | Eliminar cliente sin ventas | Correcto | [Ver](https://explorer.solana.com/tx/3VKFkJbokWnxJhiugpChk8yB3wdxYDF8q5yccz5aC4ArfDB3ZC2SGZzaKMpGTtQnjPw985QP5tCmU9Wc34gidFfa?cluster=devnet) |
| 9 | Mejora: nombre vacío | Rechazado (`NombreVacio`) | (rechazada en la simulación) |
| 10 | Mejora: monto en cero | Rechazado (`MontoInvalido`) | (rechazada en la simulación) |
| 11 | Mejora: monto mayor al máximo | Rechazado (`MontoExcedido`) | (rechazada en la simulación) |
| 12 | Limpieza: eliminar segundo cliente | Correcto | [Ver](https://explorer.solana.com/tx/5GjQuZ3CyoRF68rt8nXJPvHn1usRV2UTZbwaf5AUWpdNj7Q6pu441N384FsyDZRw8UE7cnmwmm1RmrHFd7Fw5Ptb?cluster=devnet) |

![Pruebas en Playground](images/capturas/01-pruebas-playground.png)

### Pruebas desde el frontend (Devnet, wallet Phantom)

Negocio de prueba: **Tienda Carlo**. Flujo comprobado: crear registro, crear cliente, registrar venta, intento de baja con ventas (rechazado por el programa), devolución y baja del cliente sin ventas.

Transacciones realizadas desde la app:

1. [Transacción 1](https://explorer.solana.com/tx/4seNXpxHETnDWeNuXq2WQkj734K4CR6pRRidVrtLPBGJAzsWiqiyKW4uVHMvqirAZpM7CQKNhDsZECT1LU6QXw9d?cluster=devnet)
2. [Transacción 2](https://explorer.solana.com/tx/2JZZqSrr9qXprPZB8kFFDMRE3ZVpDTwbFwgeryVibTEcJzbXsNfUcFofXD43vLBy56AxY1BwCUPM4T9jpFyaEb68?cluster=devnet)
3. [Transacción 3](https://explorer.solana.com/tx/5EqMKyJenzE27XyKM3ujgCphd755w9aqMVReR7VkG95Dm3EzL71HdLUDtXmecLWhWoXxUiyYrnfJUNeX9yYiKsUh?cluster=devnet)
4. [Transacción 4](https://explorer.solana.com/tx/2mbv6pzf5UyxxpxevEihvh5mf4Es9ZqdetuBpU5EqWWM9KyAUUR98XnyfTJ88EWwCBb7x8DpwryWxcfyUW84S6h9?cluster=devnet)
5. [Transacción 5](https://explorer.solana.com/tx/UDWiBUksjATEsSWfLdxPoHbHX6brXZNwR9HvmeaiVLz7zBaW597d4SV2zRayHAY6pr3zv8Ht68dvpZVxB1w4gD2?cluster=devnet)
6. [Transacción 6](https://explorer.solana.com/tx/5q2oEyJyQp32YpQXVna46H4UL9JFP28wJUum2s5yeLCQZh5FfHViDjJMCiN3duJVr7PBxgwPSHXmZ2onPE1FvypZ?cluster=devnet)
7. [Transacción 7](https://explorer.solana.com/tx/2mdFCqT1kUf8Keoe651fuA8MUQ2feCY4CtW5ttURXnUNe2ek5qgMRc1y9Dhs5ZR6fu7aJr2BJZv7RSjemx2o7yXq?cluster=devnet)
8. [Transacción 8](https://explorer.solana.com/tx/675AnBY5sjmkDyiVryYhUnsyg4ZydsE3YPJQyqng7pK2JMVLYjTsNFoR5Aqtz9DTGPLetPFR1iDGHNPYXaJQr9TB?cluster=devnet)

![Registro creado](images/capturas/02-registro-creado.png)
![Baja con ventas rechazada](images/capturas/03-baja-rechazada.png)
![Baja sin ventas confirmada](images/capturas/04-baja-confirmada.png)

`npm run verificar` también pasa: revisión de tipos, 9 pruebas del frontend, coherencia del contrato (IDL, Program ID y cliente generado) y build.

## Uso de herramientas de apoyo

Parte de este trabajo se desarrolló con ayuda de un asistente de IA, lo cual el curso permite. El código fue revisado, ejecutado y probado en Devnet por el participante.
