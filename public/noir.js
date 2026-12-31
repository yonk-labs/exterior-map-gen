// A print palette shared by the Canvas map and the WebGL ink pass.
// RGB values are display bytes. Effects move ink boundaries before quantizing.
const noir = (() => {
  const black = [0,0,0], white = [255,255,255], red = [220,20,60];
  const accents = { steel:[106,118,133], neon:[0,216,235], pulp:[232,172,31] };
  function options(name, hex, dots, grain) {
    const accent = name === 'custom' ? [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)) : accents[name];
    return { red, accent, steel:name === 'steel', dots, grain };
  }

  // Give the tile types a predictable value before printing. In particular,
  // doors and cover stay distinct from walls, even in the lightest eras.
  const tiles = ['#aaaaaa','#585858','#ededed','#fff','#101010','#dc143c','#303030',
    '#215579','#dbdbdb','#ddd','#aea157','#272727','#dc143c','#181818','#898989','#343434','#3c3c3c','#4f86a0'];

  // A small repeating screen of diagonal dots with deterministic paper grain.
  function screen(style) {
    const offsets = new Int16Array(64*64);
    for (let i=0; i<offsets.length; i++) {
      const x=i%64, y=i>>6;
      const dot = Math.cos(Math.PI*(x+y)/4) + Math.cos(Math.PI*(x-y)/4);
      const n = Math.sin(i*91.17)*43758.5453;
      offsets[i] = (style.dots ? dot*24 : 0) + (style.grain ? (n-Math.floor(n)-.5)*94 : 0);
    }
    return offsets;
  }
  const luma = (r,g,b) => .299*r + .587*g + .114*b;
  function print(image,style) {
    const {data,width,height} = image, offsets = screen(style);
    const {accent,steel} = style;
    for (let y=0, i=0; y<height; y++) for (let x=0; x<width; x++, i+=4) {
      const r=data[i], g=data[i+1], b=data[i+2];
      const tone = luma(r,g,b);
      const delta = offsets[(y&63)*64+(x&63)];
      let ink;
      if (r>105 && r-g>64 && r-b>42 && g<r*.64) ink=red;
      else if (accent && !steel && ((b-r>38 && b>100) || (r-b>90 && g>130))) ink=accent;
      else if (steel) {
        const level = tone+delta*.73;
        ink = level<78 ? black : level<161 ? accent : white;
      } else ink = tone+delta<128 ? black : white;
      data[i]=ink[0]; data[i+1]=ink[1]; data[i+2]=ink[2];
    }
    return image;
  }
  return { options, print, tiles, luma };
})();
if (typeof module !== 'undefined') module.exports = noir;
