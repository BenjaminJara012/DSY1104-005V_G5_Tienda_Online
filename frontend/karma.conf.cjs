module.exports = function (config) {
  config.set({
    frameworks: ["jasmine"],

    files: [
  {
    pattern: "tests/.karma/productos.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/carrito.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/checkout.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/apiTienda.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/catalogo.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/auth.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/ordenesApi.bundle.js",
    watched: false
  },
  {
  pattern: "tests/.karma/apiTiendaAuth.bundle.js",
  watched: false
  },
  {
    pattern: "tests/.karma/adminApi.bundle.js",
    watched: false
  },
  {
    pattern: "tests/.karma/reportesApi.bundle.js",
    watched: false
  }
],

    browsers: ["ChromeHeadless"],

    singleRun: true,

    reporters: ["spec", "coverage"],

    coverageReporter: {
      dir: "coverage",
      reporters: [
        { type: "html", subdir: "html" },
        { type: "text-summary" },
        { type: "lcovonly", subdir: "." }
      ]
    },

    client: {
      clearContext: false
    },

    browserNoActivityTimeout: 60000
  });
};