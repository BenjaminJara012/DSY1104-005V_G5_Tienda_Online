const esbuild = require("esbuild");
const babel = require("@babel/core");
const istanbul = require("babel-plugin-istanbul");
const fs = require("fs");
const path = require("path");

const destino = path.resolve(
  __dirname,
  "../tests/.karma"
);

fs.mkdirSync(destino, { recursive: true });

// Archivos de pruebas de tienda y autenticación, administración y reportes.
const archivos = [
  "productos.spec.js",
  "carrito.spec.js",
  "checkout.spec.js",
  "apiTienda.spec.js",
  "catalogo.spec.js",
  "auth.spec.js",
  "ordenesApi.spec.js",
  "apiTiendaAuth.spec.js",
  "adminApi.spec.js",
  "reportesApi.spec.js"
];

// Instrumenta los servicios para medir su cobertura.
const instrumentarServicios = {
  name: "instrumentar-servicios",

  setup(build) {
    build.onLoad(
      {
        filter: /src[\\/]services[\\/].*\.js$/
      },
      async (args) => {
        const codigo = fs.readFileSync(
          args.path,
          "utf8"
        );

        const resultado = await babel.transformAsync(
          codigo,
          {
            filename: args.path,
            babelrc: false,
            configFile: false,
            plugins: [
              [
                istanbul,
                {
                  include: ["**/src/services/**/*.js"],
                  exclude: []
                }
              ]
            ]
          }
        );

        return {
          contents: resultado.code,
          loader: "js"
        };
      }
    );
  }
};

// Genera los bundles utilizados por Karma.
async function preparar() {
  for (const archivo of archivos) {
    const entrada = path.resolve(
      __dirname,
      "../tests",
      archivo
    );

    const salida = path.join(
      destino,
      archivo.replace(".spec.js", ".bundle.js")
    );

    await esbuild.build({
      entryPoints: [entrada],
      bundle: true,
      platform: "browser",
      format: "iife",
      target: "es2020",
      outfile: salida,

      define: {
        "import.meta.env.VITE_TIENDA_API_URL":
          JSON.stringify("http://localhost:8085/api/v1")
      },

      plugins: [instrumentarServicios]
    });
  }

  console.log("Pruebas preparadas con cobertura.");
}

preparar().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});