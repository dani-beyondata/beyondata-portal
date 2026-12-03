/* ════════════════════════════════════════════════════════════════════════
   BeyonData · BI — REGISTRO DE TEMAS (datos, no motor)
   El MOTOR (cómo se aplican estos tokens) vive en tool.html. Aquí solo el DATO.
   Un tema setea los tokens de BASE; los de DOMINIO derivan de la base en el
   :root de tool.html salvo que el tema los pise (p.ej. una paleta de series
   propia). Azul BeyonData es el tema por defecto SIEMPRE.
   A futuro: los temas custom (creados en el editor) se guardan en Supabase y
   se fusionan con estos built-in en BD_THEMES.themes en runtime.

   DICCIONARIO (un único set para toda la tool):
   · Chasis    --k-bg --k-ink --k-mut --k-border --k-panel --k-rule --k-track --k-radius --k-font
   · Semántico --k-good --k-warn --k-bad --k-accent  (+ -soft = fondo de píldora)
   · Marca     --k-brand --k-brand-dark
   · Gráficos  --k-series-1..8 --k-heat-from --k-heat-to --k-heat-mid --k-pos --k-neg
   · Ejes      --k-axis-line --k-axis-grid --k-axis-label
   · Tablas    --k-grid --k-zebra --k-head-bg --k-head-ink --k-total-bg --k-total-ink
   · Slicers   --k-chip-bg --k-chip-ink --k-chip-border --k-chip-sel-bg --k-chip-sel-ink
   · Chrome    --k-topbar-bg --k-topbar-ink --k-canvas-bg --k-editor-bg --k-teal
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  // Paletas de series reutilizadas por los temas
  const SERIES_AZUL = ["#3D65A8","#E0A800","#56B14E","#A0453D","#7B6FB0","#2BA8A0","#C77F3E","#8A8F98"];
  const SERIES_SOBRIA = ["#1E3A5F","#5B7BA5","#9BB0CC","#C2A33E","#6E8F6A","#A66A5E","#7E7596","#9AA0A8"];


  // ── Mode A (Economist × BeyonData) · defaults per visual type (#128) ──
  const EC_INK="#14171C", EC_MUT="#6B717C", EC_GRID="#EDEFF2", EC_FONT="'Helvetica Neue',Helvetica,Arial,sans-serif";
  const EC_NOBOX={ bg:"transparent", border:0, radius:0, shadow:"none", opacity:1 };
  const EC_CHIP={ shape:"square", bg:"#FFFFFF", fg:"#2B3038", border:1, borderC:"#D5D9E0", shadow:false, selBg:"#1E3A5F", selFg:"#FFFFFF",
                  selBorderC:"#1E3A5F", fsize:12, weight:500, padX:8, padY:3, gap:3, layout:"line", align:"flex-start", hideTitle:false };
  const EC_CHROME={ "--surface":"transparent", "--border":"transparent", "--muted":EC_MUT };   // slicer/chip cards: no card
  const EC_TBL={ zebra:false, sticky:true, totalsFreeze:true, fontFamily:EC_FONT,
                 borders:{ h:true, v:false, outer:false, color:EC_GRID, width:"thin", style:"solid" },
                 fx:{ tHead:{ on:true, json:'{"head": {"bg": "#FFFFFF", "color": "#6B717C", "line": 1}}' }, tPad:{ on:true, json:'{"padY":5,"padX":8}' } } };
  const EC_AXES={ axisColor:EC_MUT, axisFontSize:11, legendPos:"top", gridStyle:"solid", gridColor:EC_GRID };
  const EC_PIE={ palette:"multi", colors:["#1E3A5F","#3D65A8","#7A9CD0","#B7CBEA","#8A8F98","#C5CAD1","#4F6B8E","#DDE3EA"],
                 sliceGap:2, sliceRound:0, pieSort:"desc", pieOuter:"72%", pieLabel:"pct", pieLabelPos:"outside",
                 pieLabelSize:11, pieLabelColor:EC_MUT, legendPos:"right", sliceLabels:true };
  const ECONOMIST_VISUAL={
    "*":          { box:EC_NOBOX, titleColor:EC_INK, titleSize:13, titleAlign:"left" },     // no cards, small left titles
    button:       { box:null }, pagenav:{ box:null },
    kpi:          { box:{ bg:"#FFFFFF", border:1, borderColor:"#E3E5E9", radius:0, shadow:"none", opacity:1 },
                    slotMap:{ r2bg:"r1bg", r3bg:"r1bg", r2bar:"r1bar", r3bar:"r1bar" },              // classic: no pills, no bars
                    themeOv:{ "--k-bg":"transparent", "--k-border":"transparent" } },
    slicer:       { chipFmt:EC_CHIP, themeOv:EC_CHROME, slTitleFmt:{ pos:"left", size:10, weight:700, color:EC_MUT } },
    resultfilter: { chipFmt:Object.assign({},EC_CHIP,{ fsize:11.5 }), themeOv:EC_CHROME },
    metricgroup:  { chipFmt:Object.assign({},EC_CHIP,{ fsize:11.5 }), themeOv:EC_CHROME },
    matrix:       Object.assign({}, EC_TBL, { typo:{ head:{ size:11 }, value:{ size:12 }, total:{ size:12 } } }),
    table:        Object.assign({}, EC_TBL, { typo:{ head:{ size:11 }, value:{ size:12.5 }, total:{ size:12.5 } },
                    totStyle:{ total:{ bg:"#FFFFFF", fg:EC_INK, bold:true, border:{ width:"med", style:"solid", color:EC_INK } } } }),
    bar:          Object.assign({}, EC_AXES, { barCategoryGap:"34%",
                    echartsOption:{ series:[{ barGap:"6%" }], legend:{ icon:"rect", itemWidth:10, itemHeight:10 } } }),
    line:         EC_AXES, area:EC_AXES, combo:EC_AXES,
    pie:          EC_PIE, donut:Object.assign({}, EC_PIE, { pieInner:"58%" }),
    map:          { colorScale:"#3D65A8", vmType:"continuous", echartsOption:{ visualMap:{ text:["High","Low"] } } }
  };

  const THEMES = {
    // ── DEFAULT · Azul BeyonData (valores actuales → cero cambio visual) ──
    "azul-beyondata": { name:"Azul BeyonData", dark:false, tokens:{
      // chasis
      "--k-bg":"#ffffff", "--k-ink":"#1a1d24", "--k-mut":"#8a8f98",
      "--k-border":"#d7dbe0", "--k-panel":"#faf9f9", "--k-rule":"#36383d",
      "--k-track":"#e6e8ec", "--k-radius":"16px",
      "--k-font":"'Segoe UI',Arial,sans-serif",
      // semánticos (+ fondos suaves de píldora)
      "--k-good":"#56B14E", "--k-good-soft":"#E9F5EA",
      "--k-warn":"#E0A800", "--k-warn-soft":"#FCF3DA",
      "--k-bad":"#A0453D",  "--k-bad-soft":"#FBECEA",
      "--k-accent":"#3D65A8", "--k-accent-soft":"#EAF0FA",
      // marca
      "--k-brand":"#3D65A8", "--k-brand-dark":"#1E3A5F",
      // gráficos
      "--k-series-1":SERIES_AZUL[0],"--k-series-2":SERIES_AZUL[1],"--k-series-3":SERIES_AZUL[2],"--k-series-4":SERIES_AZUL[3],
      "--k-series-5":SERIES_AZUL[4],"--k-series-6":SERIES_AZUL[5],"--k-series-7":SERIES_AZUL[6],"--k-series-8":SERIES_AZUL[7],
      "--k-heat-from":"#DBE7F7","--k-heat-to":"#1E3A5F","--k-heat-mid":"#E0A800",
      "--k-pos":"#56B14E","--k-neg":"#A0453D",
      "--k-axis-line":"#6E7079","--k-axis-grid":"#E0E6F1","--k-axis-label":"#6E7079",
      // tablas
      "--k-grid":"#E2E8EB","--k-zebra":"#f6f8fa","--k-head-bg":"#1E3A5F","--k-head-ink":"#ffffff",
      "--k-total-bg":"#e9eff5","--k-total-ink":"#1E3A5F",
      // slicers/chips
      "--k-chip-bg":"#ffffff","--k-chip-ink":"#1A2B33","--k-chip-border":"#E2E8EB",
      "--k-chip-sel-bg":"#3D65A8","--k-chip-sel-ink":"#ffffff",
      // chrome
      "--k-topbar-bg":"#1E3A5F","--k-topbar-ink":"#ffffff","--k-canvas-bg":"#eef1f4",
      "--k-editor-bg":"#ffffff","--k-teal":"#12776b"
    }},

    // ── Minimal claro (gris sobrio, acento azul apagado) ──
    "minimal-claro": { name:"Minimal claro", dark:false, tokens:{
      "--k-bg":"#ffffff","--k-ink":"#222629","--k-mut":"#9aa0a6",
      "--k-border":"#e7e9ec","--k-panel":"#f7f8f9","--k-rule":"#c7ccd1",
      "--k-track":"#edeff2","--k-radius":"12px","--k-font":"'Segoe UI',Arial,sans-serif",
      "--k-good":"#3F9D57","--k-good-soft":"#ECF5EE","--k-warn":"#C79400","--k-warn-soft":"#F7F0DA",
      "--k-bad":"#B04A3F","--k-bad-soft":"#F6ECEA","--k-accent":"#4A6FA5","--k-accent-soft":"#EEF2F8",
      "--k-brand":"#4A6FA5","--k-brand-dark":"#2C3E52",
      "--k-series-1":SERIES_SOBRIA[0],"--k-series-2":SERIES_SOBRIA[1],"--k-series-3":SERIES_SOBRIA[2],"--k-series-4":SERIES_SOBRIA[3],
      "--k-series-5":SERIES_SOBRIA[4],"--k-series-6":SERIES_SOBRIA[5],"--k-series-7":SERIES_SOBRIA[6],"--k-series-8":SERIES_SOBRIA[7],
      "--k-heat-from":"#EEF2F8","--k-heat-to":"#2C3E52","--k-heat-mid":"#C79400","--k-pos":"#3F9D57","--k-neg":"#B04A3F",
      "--k-axis-line":"#c7ccd1","--k-axis-grid":"#edeff2","--k-axis-label":"#8a929b",
      "--k-grid":"#edeff2","--k-zebra":"#f7f8f9","--k-head-bg":"#2C3E52","--k-head-ink":"#ffffff",
      "--k-total-bg":"#eef0f3","--k-total-ink":"#222629",
      "--k-chip-bg":"#ffffff","--k-chip-ink":"#222629","--k-chip-border":"#e7e9ec","--k-chip-sel-bg":"#4A6FA5","--k-chip-sel-ink":"#ffffff",
      "--k-topbar-bg":"#2C3E52","--k-topbar-ink":"#ffffff","--k-canvas-bg":"#f1f3f5","--k-editor-bg":"#ffffff","--k-teal":"#2f7d72"
    }},

    // ── Oscuro ──
    "oscuro": { name:"Oscuro", dark:true, tokens:{
      "--k-bg":"#171a21","--k-ink":"#e8eaed","--k-mut":"#9aa0ab",
      "--k-border":"#2a2f3a","--k-panel":"#1e222b","--k-rule":"#3a4150",
      "--k-track":"#2a2f3a","--k-radius":"16px","--k-font":"'Segoe UI',Arial,sans-serif",
      "--k-good":"#5EC45A","--k-good-soft":"#1d2a1e","--k-warn":"#E7B53C","--k-warn-soft":"#2c2614",
      "--k-bad":"#E0685C","--k-bad-soft":"#2c1b19","--k-accent":"#6C9BE6","--k-accent-soft":"#17233a",
      "--k-brand":"#6C9BE6","--k-brand-dark":"#0E1A2E",
      "--k-series-1":"#6C9BE6","--k-series-2":"#E7B53C","--k-series-3":"#5EC45A","--k-series-4":"#E0685C",
      "--k-series-5":"#A99BE0","--k-series-6":"#4FC7BD","--k-series-7":"#E09A5A","--k-series-8":"#9aa0ab",
      "--k-heat-from":"#17233a","--k-heat-to":"#6C9BE6","--k-heat-mid":"#E7B53C","--k-pos":"#5EC45A","--k-neg":"#E0685C",
      "--k-axis-line":"#3a4150","--k-axis-grid":"#2a2f3a","--k-axis-label":"#9aa0ab",
      "--k-grid":"#2a2f3a","--k-zebra":"#1b1f27","--k-head-bg":"#0E1A2E","--k-head-ink":"#e8eaed",
      "--k-total-bg":"#20262f","--k-total-ink":"#e8eaed",
      "--k-chip-bg":"#1e222b","--k-chip-ink":"#e8eaed","--k-chip-border":"#2a2f3a","--k-chip-sel-bg":"#6C9BE6","--k-chip-sel-ink":"#0E1A2E",
      "--k-topbar-bg":"#0E1A2E","--k-topbar-ink":"#e8eaed","--k-canvas-bg":"#12151b","--k-editor-bg":"#1e222b","--k-teal":"#2BA8A0"
    }},

    // ── Crema editorial (blanco cálido sobre crema · acento azul apagado · semánticos terrosos) ──
    "crema-editorial": { name:"Crema editorial", dark:false, tokens:{
      // chasis — tarjetas blanco cálido, lienzo crema, tinta espresso
      "--k-bg":"#FFFDF8","--k-ink":"#2C2A24","--k-mut":"#948B7B",
      "--k-border":"#E8E1D2","--k-panel":"#FBF7EF","--k-rule":"#D8D0C0",
      "--k-track":"#ECE5D6","--k-radius":"14px","--k-font":"'Segoe UI',system-ui,Arial,sans-serif",
      // semánticos terrosos + soft (tinte cálido)
      "--k-good":"#5E8C55","--k-good-soft":"#EAF0E4","--k-warn":"#C39A3C","--k-warn-soft":"#F6EFD9",
      "--k-bad":"#B0574A","--k-bad-soft":"#F4E4DE","--k-accent":"#5A7A9E","--k-accent-soft":"#E7ECF2",
      // marca — acento azul apagado
      "--k-brand":"#5A7A9E","--k-brand-dark":"#33465C",
      // gráficos — paleta terrosa/apagada coherente
      "--k-series-1":"#5A7A9E","--k-series-2":"#C39A3C","--k-series-3":"#6E9064","--k-series-4":"#BC6F55",
      "--k-series-5":"#8A6E90","--k-series-6":"#4E8F88","--k-series-7":"#B08A5A","--k-series-8":"#9A9080",
      "--k-heat-from":"#EFEADD","--k-heat-to":"#33465C","--k-heat-mid":"#C39A3C",
      "--k-pos":"#5E8C55","--k-neg":"#B0574A",
      "--k-axis-line":"#BBAF9C","--k-axis-grid":"#ECE5D6","--k-axis-label":"#948B7B",
      // tablas
      "--k-grid":"#E8E1D2","--k-zebra":"#FAF6EE","--k-head-bg":"#33465C","--k-head-ink":"#ffffff",
      "--k-total-bg":"#F0E9DB","--k-total-ink":"#33465C",
      // slicers
      "--k-chip-bg":"#FFFDF8","--k-chip-ink":"#2C2A24","--k-chip-border":"#E8E1D2",
      "--k-chip-sel-bg":"#5A7A9E","--k-chip-sel-ink":"#ffffff",
      // chrome — barra carbón cálido, lienzo crema
      "--k-topbar-bg":"#3A352C","--k-topbar-ink":"#F5EFE3","--k-canvas-bg":"#F4EEE1",
      "--k-editor-bg":"#FBF7EF","--k-teal":"#4E8F88"
    }}
  ,
    // ── Economist × BeyonData (Mode A · Sales / daily operations) ──
    // Flat, square, hairline rules, white canvas, one-hue blue ramp. Defined on the TCH report (3-dic-2026).
    "economist": { name:"Economist × BeyonData", dark:false, tokens:{
      // chassis — no cards: transparent panels, hairlines, square corners
      "--k-bg":"#FFFFFF","--k-ink":"#14171C","--k-mut":"#6B717C",
      "--k-border":"#E3E5E9","--k-panel":"transparent","--k-rule":"#E3E5E9",
      "--k-track":"#EEF0F3","--k-radius":"0px","--k-font":"'Helvetica Neue',Helvetica,Arial,sans-serif",
      // semantic (+ soft)
      "--k-good":"#2F7A34","--k-good-soft":"#E9F3EA","--k-warn":"#C9930A","--k-warn-soft":"#FBF2DC",
      "--k-bad":"#B4322A","--k-bad-soft":"#F8E6E4","--k-accent":"#3D65A8","--k-accent-soft":"#EAF0FA",
      // brand
      "--k-brand":"#3D65A8","--k-brand-dark":"#1E3A5F",
      // charts — one-hue blue ramp, greys last
      "--k-series-1":"#1E3A5F","--k-series-2":"#3D65A8","--k-series-3":"#7A9CD0","--k-series-4":"#B7CBEA",
      "--k-series-5":"#8A8F98","--k-series-6":"#C5CAD1","--k-series-7":"#4F6B8E","--k-series-8":"#DDE3EA",
      "--k-heat-from":"#FFFFFF","--k-heat-to":"#D3DFF2","--k-heat-mid":"#7A9CD0",
      "--k-pos":"#2F7A34","--k-neg":"#B4322A",
      "--k-axis-line":"#C9CDD3","--k-axis-grid":"#EDEFF2","--k-axis-label":"#6B717C",
      // tables — white head with grey ink, hairline grid, tinted total
      "--k-grid":"#EDEFF2","--k-zebra":"#F7F8FA","--k-head-bg":"#FFFFFF","--k-head-ink":"#6B717C",
      "--k-total-bg":"#F3F6FB","--k-total-ink":"#14171C",
      // slicers/chips — square, navy when selected
      "--k-chip-bg":"#FFFFFF","--k-chip-ink":"#14171C","--k-chip-border":"#D5D9E0",
      "--k-chip-sel-bg":"#1E3A5F","--k-chip-sel-ink":"#FFFFFF",
      // chrome — navy bar, white canvas
      "--k-topbar-bg":"#1E3A5F","--k-topbar-ink":"#FFFFFF","--k-canvas-bg":"#FFFFFF",
      "--k-editor-bg":"#FFFFFF","--k-teal":"#3D65A8"
    },
    // #128 · the Mode A recipe travels with the theme. Defaults per visual type; a visual's own key always wins.
    visual: ECONOMIST_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"square", bg:"transparent", ink:"#B9C7DC", selBg:"#FFFFFF", selInk:"#1E3A5F", size:13, bold:true, font:"'Helvetica Neue',Helvetica,Arial,sans-serif" } },
    page:   { canvas:{ bg:{ type:"color", color:"#FFFFFF", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    }
  };

  window.BD_THEMES = { _default:"azul-beyondata", themes:THEMES };
})();
