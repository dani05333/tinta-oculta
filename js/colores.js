// La caja de colores: 48 colores. [clave, nombre, hex]
const CAJA = [
['crema','Crema','#fbeecb'],['vainilla','Vainilla','#f9dc8f'],['limon','Limón','#f7e03c'],['sol','Amarillo sol','#fbbf24'],
['mostaza','Mostaza','#c9971c'],['durazno','Durazno','#fbc4a0'],['mandarina','Mandarina','#f98b2b'],['zorro','Naranja tostado','#dd6420'],
['ladrillo','Ladrillo','#a8432a'],['coral','Coral','#f8766a'],['rojo','Rojo','#d92b2f'],['vino','Vino','#7d1d38'],
['rosaclaro','Rosa claro','#f9cfd8'],['rosa','Rosa','#f18cae'],['fucsia','Fucsia','#d43a86'],['ciruela','Ciruela','#6d2a63'],
['lavanda','Lavanda','#cfc0ec'],['lila','Lila','#a486d6'],['violeta','Violeta','#6c48b0'],['uva','Uva','#412a73'],
['noche','Azul noche','#17224d'],['marino','Azul marino','#24407f'],['azul','Azul','#2f6bc6'],['cielo','Celeste','#6fb1e8'],
['hielo','Azul hielo','#c4e2f4'],['petroleo','Petróleo','#12505e'],['turquesa','Turquesa','#1d9da3'],['aqua','Aguamarina','#79d3c8'],
['menta','Menta','#c3ebd2'],['lima','Lima','#b4d334'],['manzana','Verde manzana','#72b43c'],['hierba','Verde hierba','#3a8a3c'],
['pino','Verde pino','#1c5637'],['oliva','Oliva','#7b8036'],['salvia','Salvia','#a3b895'],['musgo','Musgo','#48542a'],
['arena','Arena','#e6cfa2'],['canela','Canela','#c08a52'],['madera','Madera','#8c5a34'],['cafe','Café','#583622'],
['chocolate','Chocolate','#33201a'],['piel','Beige rosado','#e6b194'],['blanco','Blanco','#ffffff'],['perla','Gris perla','#d5d8dc'],
['gris','Gris','#9298a3'],['pizarra','Pizarra','#58616f'],['carbon','Carbón','#33383f'],['negro','Negro','#14151a']
].map(([k,nombre,hex],i)=>({k,nombre,hex,i,rgb:[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16))}));
let PAL = CAJA; // colores de la lámina abierta: la caja normal o los de una foto
const C = Object.fromEntries(CAJA.map(c=>[c.k,c.hex]));
