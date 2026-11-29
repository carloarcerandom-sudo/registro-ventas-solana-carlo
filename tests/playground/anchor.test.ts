// Pruebas del programa Registro de Ventas (Solana Playground)
// web3, BN, pg y assert ya vienen disponibles globalmente



describe("Registro de ventas", () => {
  const enc = (t: string) => Buffer.from(t);
  const u16 = (n: number) => new Uint8Array([n & 255, (n >> 8) & 255]);
  const pda = (seeds: Uint8Array[]) =>
    web3.PublicKey.findProgramAddressSync(seeds, pg.PROGRAM_ID)[0];

  const owner = pg.wallet.publicKey;
  const nombreNegocio = "Tienda" + (Date.now() % 1000000); // nombre unico en cada corrida
  const registro = pda([enc("registro"), enc(nombreNegocio), owner.toBuffer()]);
  const cliente = (id: number) =>
    pda([enc("cliente"), registro.toBuffer(), u16(id)]);
  const venta = (id: number, sku: string) =>
    pda([enc("venta"), cliente(id).toBuffer(), enc(sku)]);
  const sistema = web3.SystemProgram.programId;

  // setTimeout no existe en Playground: se pausa con consultas ligeras a la red
  const esperar = async () => {
  for (let k = 0; k < 3; k++) {
    await pg.connection.getSlot();
  }
};

  // Lee un dato de la cadena y reintenta hasta que se cumpla la condicion.
  // En devnet las cuentas tardan unos segundos en ser visibles.
  async function leer(fn: () => Promise<any>, cond: (x: any) => boolean = () => true) {
    let ultimo: any = new Error("Sin intentos");
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fn();
        if (cond(r)) return r;
        ultimo = new Error("La condicion aun no se cumple");
      } catch (e) {
        ultimo = e;
      }
      await esperar();
    }
    throw ultimo;
  }

  // Comprueba que una transaccion sea rechazada con el error esperado
  async function debeFallar(promesa: Promise<any>, codigo: string) {
    let error: any = null;
    try {
      await promesa;
    } catch (e) {
      error = e;
    }
    if (error === null) {
      throw new Error("Debio fallar con " + codigo + " y se ejecuto");
    }
    const texto =
      (error.error?.errorCode?.code ?? "") +
      " " +
      (error.message ?? "") +
      " " +
      JSON.stringify(error.logs ?? "");
    assert(texto.includes(codigo), "Se esperaba " + codigo + " y llego: " + texto);
    console.log("Rechazado correctamente con:", codigo);
  }

  it("1. Crear negocio", async () => {
    const tx = await pg.program.methods
      .crearRegistro(nombreNegocio)
      .accounts({ owner, registro, systemProgram: sistema })
      .rpc();
    console.log("Tx crear negocio:", tx);
    const r = await leer(() => pg.program.account.registro.fetch(registro));
    assert(r.nombreNegocio === nombreNegocio);
    assert(r.idCounter === 0);
  });

  it("2. Crear clientes", async () => {
    const tx1 = await pg.program.methods
      .crearCliente("Ana")
      .accounts({ owner, registro, cliente: cliente(1), systemProgram: sistema })
      .rpc();
    console.log("Tx cliente 1:", tx1);
    const tx2 = await pg.program.methods
      .crearCliente("Luis")
      .accounts({ owner, registro, cliente: cliente(2), systemProgram: sistema })
      .rpc();
    console.log("Tx cliente 2:", tx2);
    const r = await leer(
      () => pg.program.account.registro.fetch(registro),
      (x) => x.idCounter === 2
    );
    assert(r.clientes.length === 2);
  });

  it("3. Registrar venta", async () => {
    const tx = await pg.program.methods
      .registrarVenta(1, "SKU01", "Cuaderno profesional", 1500)
      .accounts({
        owner,
        registro,
        cliente: cliente(1),
        venta: venta(1, "SKU01"),
        systemProgram: sistema,
      })
      .rpc();
    console.log("Tx venta:", tx);
    await leer(() => pg.program.account.venta.fetch(venta(1, "SKU01")));
  });

  it("4. Consultar registro", async () => {
    const c = await leer(
      () => pg.program.account.cliente.fetch(cliente(1)),
      (x) => x.compras === 1
    );
    const v = await leer(() => pg.program.account.venta.fetch(venta(1, "SKU01")));
    console.log("Cliente:", c.nombre, "| compras:", c.compras);
    console.log("Venta:", v.sku, v.descripcion, v.monto);
    assert(v.monto === 1500);
  });

  it("5. Modificar importe", async () => {
    const tx = await pg.program.methods
      .cambiarMonto(1, "SKU01", 2000)
      .accounts({
        owner,
        registro,
        cliente: cliente(1),
        venta: venta(1, "SKU01"),
      })
      .rpc();
    console.log("Tx cambiar monto:", tx);
    const v = await leer(
      () => pg.program.account.venta.fetch(venta(1, "SKU01")),
      (x) => x.monto === 2000
    );
    assert(v.monto === 2000);
  });

  it("6. Eliminar cliente CON ventas (debe rechazarse)", async () => {
    await debeFallar(
      pg.program.methods
        .eliminarCliente(1)
        .accounts({ owner, registro, cliente: cliente(1) })
        .rpc(),
      "ClienteConVentas"
    );
    const info = await pg.connection.getAccountInfo(cliente(1));
    assert(info !== null, "El cliente no debio cerrarse");
  });

  it("7. Devolver venta", async () => {
    const tx = await pg.program.methods
      .hacerDevolucion(1, "SKU01")
      .accounts({
        owner,
        registro,
        cliente: cliente(1),
        venta: venta(1, "SKU01"),
      })
      .rpc();
    console.log("Tx devolucion:", tx);
    const c = await leer(
      () => pg.program.account.cliente.fetch(cliente(1)),
      (x) => x.compras === 0
    );
    assert(c.compras === 0);
    const info = await leer(
      () => pg.connection.getAccountInfo(venta(1, "SKU01")),
      (x) => x === null
    );
    assert(info === null, "La venta debio cerrarse");
  });

  it("8. Eliminar cliente SIN ventas", async () => {
    const tx = await pg.program.methods
      .eliminarCliente(1)
      .accounts({ owner, registro, cliente: cliente(1) })
      .rpc();
    console.log("Tx eliminar cliente:", tx);
    const info = await leer(
      () => pg.connection.getAccountInfo(cliente(1)),
      (x) => x === null
    );
    assert(info === null, "El cliente debio cerrarse");
    const r = await leer(
      () => pg.program.account.registro.fetch(registro),
      (x) => x.clientes.length === 1
    );
    assert(r.clientes.length === 1);
  });

  it("9. Mejora: nombre vacio rechazado", async () => {
    // El contador del registro va en 2, asi que el siguiente cliente seria el 3
    await debeFallar(
      pg.program.methods
        .crearCliente("   ")
        .accounts({
          owner,
          registro,
          cliente: cliente(3),
          systemProgram: sistema,
        })
        .rpc(),
      "NombreVacio"
    );
  });

  it("10. Mejora: monto en cero rechazado", async () => {
    await debeFallar(
      pg.program.methods
        .registrarVenta(2, "SKU02", "Lapiz", 0)
        .accounts({
          owner,
          registro,
          cliente: cliente(2),
          venta: venta(2, "SKU02"),
          systemProgram: sistema,
        })
        .rpc(),
      "MontoInvalido"
    );
  });

  it("11. Mejora: monto mayor al maximo rechazado", async () => {
    await debeFallar(
      pg.program.methods
        .registrarVenta(2, "SKU02", "Lapiz", 1000001)
        .accounts({
          owner,
          registro,
          cliente: cliente(2),
          venta: venta(2, "SKU02"),
          systemProgram: sistema,
        })
        .rpc(),
      "MontoExcedido"
    );
  });

  it("12. Limpieza: eliminar el segundo cliente", async () => {
    const tx = await pg.program.methods
      .eliminarCliente(2)
      .accounts({ owner, registro, cliente: cliente(2) })
      .rpc();
    console.log("Tx eliminar cliente 2:", tx);
    const info = await leer(
      () => pg.connection.getAccountInfo(cliente(2)),
      (x) => x === null
    );
    assert(info === null);
  });
});