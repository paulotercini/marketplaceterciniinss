// F303 · nenhum texto passa da borda do quadro, em 1920 px e no celular de 390 px (a lógica está em f303-comum.js)
process.env.F303_TELAS ||= "1920,cel";
require("./f303-comum");
