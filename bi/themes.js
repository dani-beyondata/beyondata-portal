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
  const TOK_SERIES=["--k-series-1","--k-series-2","--k-series-3","--k-series-4","--k-series-5","--k-series-6","--k-series-7","--k-series-8"];   // colours by theme token
  const EC_PIE={ palette:"multi", colors:TOK_SERIES,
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


  // ── BeyonData · Warm and New Yorker · Editorial: same recipe shape, different skin ──
  function recipe(o){   // o = per-theme choices; returns visual defaults per type
    const tbl={ zebra:!!o.zebra, sticky:true, totalsFreeze:true, fontFamily:o.font,
      borders:{ h:true, v:false, outer:false, color:o.grid, width:"thin", style:"solid" },
      fx:{ tHead:{ on:true, json:JSON.stringify({ head:o.head }) }, tPad:{ on:true, json:'{"padY":5,"padX":8}' } } };
    const axes={ axisColor:o.mut, axisFontSize:11, legendPos:"top", gridStyle:"solid", gridColor:o.grid };
    const pie={ echartsOption:{ legend:{ textStyle:{ color:o.legendInk||o.mut } } }, palette:"multi", colors:TOK_SERIES, sliceGap:o.sliceGap, sliceRound:0, pieSort:"desc", pieOuter:"72%", pieLabel:"pct",
      pieLabelPos:"outside", pieLabelSize:11, pieLabelColor:o.mut, legendPos:"right", sliceLabels:true };
    const chips={ box:EC_NOBOX, chipFmt:o.chip, themeOv:{ "--surface":"transparent", "--border":"transparent", "--muted":o.mut } };
    return {
      "*": { box:o.card, titleColor:o.title, titleSize:o.titleSize, titleAlign:"left" },
      text:{ box:EC_NOBOX }, html:{ box:EC_NOBOX }, button:{ box:null }, pagenav:{ box:null },
      kpi: Object.assign({ box:o.kpiBox, themeOv:{ "--k-bg":"transparent", "--k-border":"transparent" } }, o.kpiFlat?{ slotMap:{ r2bg:"r1bg", r3bg:"r1bg", r2bar:"r1bar", r3bar:"r1bar" } }:{},
                         o.kpiPreset?{ preset:o.kpiPreset, slotMap:o.kpiSlotMap||{} }:{}),   // a theme can switch the KPI layout
      slicer: Object.assign({}, chips, { slTitleFmt:o.slTitle }),
      resultfilter: Object.assign({}, chips, { chipFmt:Object.assign({}, o.chip, { fsize:o.chip.fsize-0.5, padX:Math.max(6,o.chip.padX-2) }) }),
      metricgroup:  Object.assign({}, chips, { chipFmt:Object.assign({}, o.chip, { fsize:o.chip.fsize-0.5, padX:Math.max(6,o.chip.padX-2) }) }),
      matrix: Object.assign({}, tbl, { typo:{ head:{ size:11 }, value:{ size:12 }, total:{ size:12 } } }),
      table:  Object.assign({}, tbl, { typo:{ head:{ size:11 }, value:{ size:12.5 }, total:{ size:12.5 } }, totStyle:{ total:o.total } }),
      bar: Object.assign({}, axes, { barCategoryGap:o.barGapCat, echartsOption:{ series:[{ barGap:"6%" }], legend:{ icon:o.legendIcon, itemWidth:10, itemHeight:10, textStyle:{ color:o.legendInk||o.mut } } } }),
      line:axes, area:axes, combo:axes, pie:pie, donut:Object.assign({}, pie, { pieInner:"58%" }),
      map: { colorScale:o.mapColor, vmType:"continuous", echartsOption:{ visualMap:{ text:["High","Low"] } } }
    };
  }
  const BD_FONT="'Segoe UI Variable','Segoe UI',system-ui,-apple-system,Roboto,Arial,sans-serif";
  const BD_SHADOW="0 1px 2px rgba(30,58,95,.05), 0 6px 20px rgba(30,58,95,.07)";
  const BEYONDATA_VISUAL=recipe({ font:BD_FONT, grid:"#EFEAE2", mut:"#7A8494", title:"#1E3A5F", titleSize:14, sliceGap:2,
    card:{ bg:"#FFFFFF", border:0, radius:14, shadow:BD_SHADOW, opacity:1 },
    kpiBox:{ bg:"#FFFFFF", border:0, radius:14, shadow:BD_SHADOW, opacity:1 },
    head:{ bg:"transparent", color:"#7A8494", line:1 },
    total:{ bg:"#FBF3E4", fg:"#1B2A3D", bold:true, border:{ width:"thin", style:"solid", color:"#E7DCC8" } },
    chip:{ shape:"pill", radius:20, bg:"#F1EDE7", fg:"#33404F", border:0, borderC:"transparent", shadow:false, selBg:"#3D65A8", selFg:"#FFFFFF",
           selBorderC:"#3D65A8", fsize:12, weight:500, padX:9, padY:4, gap:4, layout:"line", align:"flex-start", hideTitle:true },
    slTitle:{ pos:"hidden" }, barGapCat:"32%", legendIcon:"roundRect", mapColor:"#3D65A8" });
  const NY_SERIF="'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif";
  const NY_SANS="'Helvetica Neue',Helvetica,Arial,sans-serif";
  const NEWYORKER_VISUAL=recipe({ font:NY_SANS, grid:"#E6E1D8", mut:"#6F6A62", title:"#121212", titleSize:15, sliceGap:1,
    card:EC_NOBOX,
    kpiBox:{ bg:"transparent", border:1, borderColor:"#D8D2C7", radius:0, shadow:"none", opacity:1 },
    head:{ bg:"transparent", color:"#121212", line:1 },
    total:{ bg:"transparent", fg:"#121212", bold:true, border:{ width:"thin", style:"solid", color:"#121212" } },
    chip:{ shape:"square", bg:"transparent", fg:"#3A3631", border:1, borderC:"#CFC8BC", shadow:false, selBg:"#121212", selFg:"#FCFBF8",
           selBorderC:"#121212", fsize:12, weight:400, padX:9, padY:3, gap:4, layout:"line", align:"flex-start", hideTitle:false },
    slTitle:{ pos:"left", size:11, weight:400, color:"#6F6A62" }, kpiFlat:true, barGapCat:"42%", legendIcon:"rect", mapColor:"#2E4A7D" });


  // ── three structural themes (#134): they change KPI layout, tab position, heading form, density — not only colours ──
  const KPI_STATS={ s1lbl:"r1lbl", s1val:"r1val", s2lbl:"r2lbl", s2val:"r2val", s3lbl:"r3lbl", s3val:"r3val" };   // classic SQL → "headline + 3 stats"
  const KPI_MAINSEC={ s1lbl:"r1lbl", s1val:"r1val", s2lbl:"r2lbl", s2val:"r2val" };                                   // classic SQL → "main + 2 secondary"
  const TM_MONO="'JetBrains Mono','SFMono-Regular','Cascadia Mono',Menlo,Consolas,monospace";
  const TERMINAL_VISUAL=recipe({ font:TM_MONO, grid:"#1C242E", mut:"#8B93A1", title:"#C9CDD4", titleSize:12, sliceGap:1, zebra:true,
    card:{ bg:"#0F141B", border:1, borderColor:"#1F2731", radius:0, shadow:"none", opacity:1 },
    kpiBox:{ bg:"#0F141B", border:1, borderColor:"#1F2731", radius:0, shadow:"none", opacity:1 },
    kpiPreset:"twodelta", kpiSlotMap:{},                                     // value + Δ vs LY + Δ vs target, coloured
    head:{ bg:"#111720", color:"#FFB000", line:1 },
    total:{ bg:"#1A1406", fg:"#FFB000", bold:true, border:{ width:"thin", style:"solid", color:"#FFB000" } },
    chip:{ shape:"square", bg:"#111720", fg:"#C9CDD4", border:1, borderC:"#2A3440", shadow:false, selBg:"#FFB000", selFg:"#0B0F14",
           selBorderC:"#FFB000", fsize:11.5, weight:600, padX:8, padY:3, gap:3, layout:"line", align:"flex-start", hideTitle:false },
    slTitle:{ pos:"left", size:10, weight:700, color:"#FFB000" }, legendInk:"#C9CDD4", barGapCat:"38%", legendIcon:"rect", mapColor:"#FFB000" });
  const FT_SERIF="'Financier Display',Georgia,'Times New Roman',serif", FT_SANS="'Metric','Helvetica Neue',Helvetica,Arial,sans-serif";
  const FT_VISUAL=recipe({ font:FT_SANS, grid:"#E6D9CE", mut:"#66605C", title:"#33302E", titleSize:14, sliceGap:1,
    card:EC_NOBOX, kpiBox:{ bg:"transparent", border:0, radius:0, shadow:"none", opacity:1 },
    kpiPreset:"twodelta", kpiSlotMap:{},                                     // number + Δ vs LY and vs target as coloured text
    head:{ bg:"transparent", color:"#33302E", line:1 },
    total:{ bg:"#F2DFCE", fg:"#33302E", bold:true, border:{ width:"thin", style:"solid", color:"#33302E" } },
    chip:{ shape:"pill", radius:3, bg:"transparent", fg:"#33302E", border:1, borderC:"#CEC6B9", shadow:false, selBg:"#33302E", selFg:"#FFF1E5",
           selBorderC:"#33302E", fsize:12, weight:500, padX:8, padY:3, gap:4, layout:"line", align:"flex-start", hideTitle:false },
    slTitle:{ pos:"left", size:10.5, weight:600, color:"#66605C" }, barGapCat:"30%", legendIcon:"rect", mapColor:"#0F5499" });
  const SW_SANS="'Helvetica Neue',Helvetica,Arial,sans-serif";
  const SWISS_VISUAL=recipe({ font:SW_SANS, grid:"#E5E5E5", mut:"#6B6B6B", title:"#000000", titleSize:13, sliceGap:0,
    card:EC_NOBOX, kpiBox:{ bg:"transparent", border:0, radius:0, shadow:"none", opacity:1 },
    kpiPreset:"mainsec", kpiSlotMap:KPI_MAINSEC,                             // headline number + LYTD and target as a quiet stat row
    head:{ bg:"transparent", color:"#000000", line:2 },
    total:{ bg:"transparent", fg:"#000000", bold:true, border:{ width:"med", style:"solid", color:"#000000" } },
    chip:{ shape:"square", bg:"transparent", fg:"#000000", border:0, borderC:"transparent", shadow:false, selBg:"#E3000F", selFg:"#FFFFFF",
           selBorderC:"#E3000F", fsize:12, weight:500, padX:7, padY:3, gap:2, layout:"line", align:"flex-start", hideTitle:false },
    slTitle:{ pos:"left", size:10, weight:700, color:"#000000" }, barGapCat:"45%", legendIcon:"rect", mapColor:"#000000" });


  // ── The Central House · Mint — the client's own brand: black + mint, warm light paper, rounded and friendly ──
  const TCH_FONT="'Poppins','Montserrat','Segoe UI',system-ui,Arial,sans-serif";
  const TCH_VISUAL=recipe({ font:TCH_FONT, grid:"#E9ECE6", mut:"#6E716B", title:"#111111", titleSize:14, sliceGap:2,
    card:{ bg:"#FFFFFF", border:1, borderColor:"#E3E6E0", radius:18, shadow:"none", opacity:1 },
    kpiBox:{ bg:"#FFFFFF", border:1, borderColor:"#E3E6E0", radius:18, shadow:"none", opacity:1 },
    head:{ bg:"#111111", color:"#00F3A3", line:0 },
    total:{ bg:"#E3FAF1", fg:"#111111", bold:true, border:{ width:"thin", style:"solid", color:"#111111" } },
    chip:{ shape:"pill", radius:20, bg:"#FFFFFF", fg:"#111111", border:1, borderC:"#D9DCD5", shadow:false, selBg:"#111111", selFg:"#00F3A3",
           selBorderC:"#111111", fsize:12, weight:600, padX:9, padY:4, gap:4, layout:"line", align:"flex-start", hideTitle:false },
    slTitle:{ pos:"left", size:10, weight:800, color:"#111111" }, legendInk:"#3A3D38", barGapCat:"30%", legendIcon:"circle", mapColor:"#00B884" });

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
      "--k-heat-from":"#DCE3EF","--k-heat-to":"#3D65A8","--k-heat-mid":"#7A9CD0","--k-cmp":"#AEB6C2",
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
  ,
    // ── BeyonData · Warm — brand blue + warm sand/amber, soft cards, borderless pill chips without titles ──
    "beyondata": { name:"BeyonData · Warm", dark:false, tokens:{
      "--k-bg":"#FFFFFF","--k-ink":"#1B2A3D","--k-mut":"#7A8494","--k-border":"#E7E2DA","--k-panel":"#FFFFFF","--k-rule":"#E7E2DA",
      "--k-track":"#EFEAE2","--k-radius":"14px","--k-font":BD_FONT,
      "--k-good":"#3E9A5A","--k-good-soft":"#E6F4EA","--k-warn":"#E3A33B","--k-warn-soft":"#FCF1DC",
      "--k-bad":"#C7553F","--k-bad-soft":"#F9E6E1","--k-accent":"#3D65A8","--k-accent-soft":"#EAF0FA",
      "--k-brand":"#3D65A8","--k-brand-dark":"#1E3A5F",
      "--k-series-1":"#3D65A8","--k-series-2":"#E39B3B","--k-series-3":"#1E3A5F","--k-series-4":"#F2C46D",
      "--k-series-5":"#7FA3D6","--k-series-6":"#C8684A","--k-series-7":"#9CB59A","--k-series-8":"#B9B0A5",
      "--k-heat-from":"#EEF3FA","--k-heat-to":"#3D65A8","--k-heat-mid":"#E39B3B","--k-cmp":"#E6CFA6",
      "--k-pos":"#3E9A5A","--k-neg":"#C7553F",
      "--k-axis-line":"#D9D3CA","--k-axis-grid":"#EFEAE2","--k-axis-label":"#7A8494",
      "--k-grid":"#EFEAE2","--k-zebra":"#FBF9F6","--k-head-bg":"#FFFFFF","--k-head-ink":"#7A8494",
      "--k-total-bg":"#FBF3E4","--k-total-ink":"#1B2A3D",
      "--k-chip-bg":"#F1EDE7","--k-chip-ink":"#33404F","--k-chip-border":"transparent","--k-chip-sel-bg":"#3D65A8","--k-chip-sel-ink":"#FFFFFF",
      "--k-topbar-bg":"#1E3A5F","--k-topbar-ink":"#FFFFFF","--k-canvas-bg":"#F6F3EE","--k-editor-bg":"#FFFFFF","--k-teal":"#3D65A8",
      // headings (masthead + section kickers read these; fallbacks = Economist)
      "--k-mast-weight":"700","--k-mast-sub-weight":"400","--k-mast-track":"-.01em","--k-mast-rule":"none",
      "--k-kick-size":"16px","--k-kick-weight":"700","--k-kick-case":"none","--k-kick-track":"0","--k-kick-color":"#1E3A5F",
      "--k-kick-bar":"#E39B3B","--k-kick-bar-w":"6px","--k-kick-bar-h":"18px","--k-kick-bar-r":"3px","--k-kick-rule":"none",
      "--k-title-weight":"600"
    },
    visual: BEYONDATA_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"pill", bg:"transparent", ink:"#C9D5E8", selBg:"#FFFFFF", selInk:"#1E3A5F", size:13, bold:true, font:BD_FONT } },
    page:   { canvas:{ bg:{ type:"color", color:"#F6F3EE", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    },
    // ── New Yorker · Editorial (Mode B · CEO reading) — paper, serif display, black rules, one deep-blue accent ──
    "newyorker": { name:"New Yorker · Editorial", dark:false, tokens:{
      "--k-bg":"#FCFBF8","--k-ink":"#121212","--k-mut":"#6F6A62","--k-border":"#DAD5CC","--k-panel":"transparent","--k-rule":"#121212",
      "--k-track":"#ECE8E1","--k-radius":"0px","--k-font":NY_SANS,
      "--k-good":"#3F7A4A","--k-good-soft":"#E8EFE6","--k-warn":"#B8862B","--k-warn-soft":"#F5EDDC",
      "--k-bad":"#A8432F","--k-bad-soft":"#F4E4DF","--k-accent":"#2E4A7D","--k-accent-soft":"#EDF0F5",
      "--k-brand":"#2E4A7D","--k-brand-dark":"#121212",
      "--k-series-1":"#2E4A7D","--k-series-2":"#A8432F","--k-series-3":"#8C9BAE","--k-series-4":"#C9B99A",
      "--k-series-5":"#121212","--k-series-6":"#5E7A66","--k-series-7":"#D9D2C5","--k-series-8":"#9A8F7E",
      "--k-heat-from":"#F2EEE6","--k-heat-to":"#2E4A7D","--k-heat-mid":"#C9B99A","--k-cmp":"#CFC6B6",
      "--k-pos":"#3F7A4A","--k-neg":"#A8432F",
      "--k-axis-line":"#BDB6AA","--k-axis-grid":"#ECE8E1","--k-axis-label":"#6F6A62",
      "--k-grid":"#E6E1D8","--k-zebra":"#F7F5F0","--k-head-bg":"transparent","--k-head-ink":"#121212",
      "--k-total-bg":"#F3EFE7","--k-total-ink":"#121212",
      "--k-chip-bg":"transparent","--k-chip-ink":"#3A3631","--k-chip-border":"#CFC8BC","--k-chip-sel-bg":"#121212","--k-chip-sel-ink":"#FCFBF8",
      "--k-topbar-bg":"#121212","--k-topbar-ink":"#FCFBF8","--k-canvas-bg":"#FCFBF8","--k-editor-bg":"#FFFFFF","--k-teal":"#2E4A7D",
      "--k-display-font":NY_SERIF,"--k-mast-size":"34px","--k-mast-weight":"400","--k-mast-sub-weight":"400","--k-mast-sub-style":"italic",
      "--k-mast-track":"0","--k-mast-rule":"3px double #121212",
      "--k-kick-font":NY_SERIF,"--k-kick-size":"21px","--k-kick-weight":"400","--k-kick-case":"none","--k-kick-track":"0",
      "--k-kick-color":"#121212","--k-kick-bar-display":"none","--k-kick-rule":"1px solid #121212",
      "--k-title-font":NY_SERIF,"--k-title-weight":"600"
    },
    visual: NEWYORKER_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"square", bg:"transparent", ink:"#A39C90", selBg:"#FCFBF8", selInk:"#121212", size:14, bold:false, font:NY_SERIF } },
    page:   { canvas:{ bg:{ type:"color", color:"#FCFBF8", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    },
    // ── Terminal · Bloomberg — dark trading floor: mono figures, amber function-key headings, tabs as a left rail, coloured Δ KPIs ──
    "terminal": { name:"Terminal · Bloomberg", dark:true, tokens:{
      "--k-bg":"#0F141B","--k-ink":"#E8E6E1","--k-mut":"#8B93A1","--k-border":"#1F2731","--k-panel":"#111720","--k-rule":"#2A3440",
      "--k-track":"#1A222C","--k-radius":"0px","--k-font":TM_MONO,
      "--k-good":"#3DDC84","--k-good-soft":"#10291C","--k-warn":"#FFB000","--k-warn-soft":"#2B2210","--k-bad":"#FF5A4E","--k-bad-soft":"#2C1412",
      "--k-accent":"#FFB000","--k-accent-soft":"#1E1808","--k-brand":"#FFB000","--k-brand-dark":"#FFB000",
      "--k-series-1":"#FFB000","--k-series-2":"#4FC3F7","--k-series-3":"#3DDC84","--k-series-4":"#FF5A4E",
      "--k-series-5":"#C792EA","--k-series-6":"#F78C6C","--k-series-7":"#89DDFF","--k-series-8":"#8B93A1",
      "--k-heat-from":"#141A22","--k-heat-to":"#B07A00","--k-heat-mid":"#4FC3F7","--k-cmp":"#56606E","--k-pos":"#3DDC84","--k-neg":"#FF5A4E",
      "--k-axis-line":"#2A3440","--k-axis-grid":"#18202A","--k-axis-label":"#8B93A1",
      "--k-grid":"#1C242E","--k-zebra":"#0C1117","--k-head-bg":"#111720","--k-head-ink":"#FFB000","--k-total-bg":"#1A1406","--k-total-ink":"#FFB000",
      "--k-chip-bg":"#111720","--k-chip-ink":"#C9CDD4","--k-chip-border":"#2A3440","--k-chip-sel-bg":"#FFB000","--k-chip-sel-ink":"#0B0F14",
      "--k-topbar-bg":"#000000","--k-topbar-ink":"#FFB000","--k-canvas-bg":"#0B0F14","--k-editor-bg":"#FFFFFF","--k-teal":"#FFB000",
      "--k-display-font":TM_MONO,"--k-mast-bg":"#000000","--k-mast-pad":"12px 16px","--k-mast-rule":"none","--k-mast-ink":"#FFB000","--k-mast-sub":"#8B93A1",
      "--k-mast-brand":"#4FC3F7","--k-mast-case":"uppercase","--k-mast-size":"22px","--k-mast-weight":"700","--k-mast-sub-weight":"400","--k-mast-track":".04em",
      "--k-kick-bg":"#151C25","--k-kick-pad":"7px 10px","--k-kick-rule":"none","--k-kick-color":"#FFB000","--k-kick-sub":"#8B93A1",
      "--k-kick-size":"12px","--k-kick-track":".08em","--k-kick-bar":"#FFB000","--k-kick-bar-w":"8px","--k-kick-bar-h":"8px",
      "--k-title-font":TM_MONO,"--k-title-weight":"600"
    },
    visual: TERMINAL_VISUAL,
    chrome: { tabsPos:"left", tabStyle:{ shape:"square", bg:"transparent", ink:"#8B93A1", selBg:"#FFB000", selInk:"#0B0F14", size:12, bold:true, font:TM_MONO } },
    page:   { canvas:{ bg:{ type:"color", color:"#0B0F14", opacity:1 }, grid:{ show:false, size:20, color:"rgba(255,255,255,.03)" } } }
    },
    // ── Financial Times — salmon paper, serif heads with the FT bar on top, Oxford/teal/claret, number + coloured Δ KPIs ──
    "ft": { name:"Financial Times · Salmon", dark:false, tokens:{
      "--k-bg":"#FFF1E5","--k-ink":"#33302E","--k-mut":"#66605C","--k-border":"#E6D9CE","--k-panel":"transparent","--k-rule":"#33302E",
      "--k-track":"#F2DFCE","--k-radius":"0px","--k-font":FT_SANS,
      "--k-good":"#0A7D5A","--k-good-soft":"#E1EFE8","--k-warn":"#FF8833","--k-warn-soft":"#FCE6D3","--k-bad":"#CC0000","--k-bad-soft":"#F8DCD6",
      "--k-accent":"#0D7680","--k-accent-soft":"#F2DFCE","--k-brand":"#990F3D","--k-brand-dark":"#0F5499",
      "--k-series-1":"#0F5499","--k-series-2":"#0D7680","--k-series-3":"#990F3D","--k-series-4":"#FF8833",
      "--k-series-5":"#262A33","--k-series-6":"#96CC28","--k-series-7":"#FF7FAA","--k-series-8":"#B3A79D",
      "--k-heat-from":"#F7E1CF","--k-heat-to":"#0F5499","--k-heat-mid":"#0D7680","--k-cmp":"#CEC6B9","--k-pos":"#0A7D5A","--k-neg":"#CC0000",
      "--k-axis-line":"#CEC6B9","--k-axis-grid":"#E9DECF","--k-axis-label":"#66605C",
      "--k-grid":"#E6D9CE","--k-zebra":"#FCE9D8","--k-head-bg":"transparent","--k-head-ink":"#33302E","--k-total-bg":"#F2DFCE","--k-total-ink":"#33302E",
      "--k-chip-bg":"transparent","--k-chip-ink":"#33302E","--k-chip-border":"#CEC6B9","--k-chip-sel-bg":"#33302E","--k-chip-sel-ink":"#FFF1E5",
      "--k-topbar-bg":"#33302E","--k-topbar-ink":"#FFF1E5","--k-canvas-bg":"#FFF1E5","--k-editor-bg":"#FFFFFF","--k-teal":"#0D7680",
      "--k-display-font":FT_SERIF,"--k-mast-size":"32px","--k-mast-weight":"700","--k-mast-sub-weight":"400","--k-mast-track":"-.01em","--k-mast-rule":"1px solid #33302E",
      "--k-kick-font":FT_SERIF,"--k-kick-size":"22px","--k-kick-weight":"400","--k-kick-case":"none","--k-kick-track":"0","--k-kick-color":"#33302E",
      "--k-kick-bar":"#33302E","--k-kick-bar-pos":"absolute","--k-kick-bar-top":"-7px","--k-kick-bar-w":"64px","--k-kick-bar-h":"4px",
      "--k-kick-pad":"0 0 4px 0","--k-kick-rule":"none","--k-kick-gap":"8px",
      "--k-title-weight":"700"
    },
    visual: FT_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"square", bg:"transparent", ink:"#CEC6B9", selBg:"#FFF1E5", selInk:"#33302E", size:13, bold:true, font:FT_SANS } },
    page:   { canvas:{ bg:{ type:"color", color:"#FFF1E5", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    },
    // ── Swiss grid — white, black, one red; huge heads, "headline + 2 stats" KPIs, no cards, no colour unless it means something ──
    "swiss": { name:"Swiss · Grid", dark:false, tokens:{
      "--k-bg":"#FFFFFF","--k-ink":"#000000","--k-mut":"#6B6B6B","--k-border":"#E5E5E5","--k-panel":"transparent","--k-rule":"#000000",
      "--k-track":"#EDEDED","--k-radius":"0px","--k-font":SW_SANS,
      "--k-good":"#1F7A3A","--k-good-soft":"#E7F2EA","--k-warn":"#D98E04","--k-warn-soft":"#FBF0D9","--k-bad":"#E3000F","--k-bad-soft":"#FCE3E4",
      "--k-accent":"#E3000F","--k-accent-soft":"#F2F2F2","--k-brand":"#E3000F","--k-brand-dark":"#000000",
      "--k-series-1":"#000000","--k-series-2":"#E3000F","--k-series-3":"#7A7A7A","--k-series-4":"#BDBDBD",
      "--k-series-5":"#4D4D4D","--k-series-6":"#F28C8C","--k-series-7":"#9E9E9E","--k-series-8":"#E0E0E0",
      "--k-heat-from":"#F4F4F4","--k-heat-to":"#1A1A1A","--k-heat-mid":"#E3000F","--k-cmp":"#C8C8C8","--k-pos":"#1F7A3A","--k-neg":"#E3000F",
      "--k-axis-line":"#000000","--k-axis-grid":"#EEEEEE","--k-axis-label":"#6B6B6B",
      "--k-grid":"#E5E5E5","--k-zebra":"#F7F7F7","--k-head-bg":"transparent","--k-head-ink":"#000000","--k-total-bg":"#F2F2F2","--k-total-ink":"#000000",
      "--k-chip-bg":"transparent","--k-chip-ink":"#000000","--k-chip-border":"transparent","--k-chip-sel-bg":"#E3000F","--k-chip-sel-ink":"#FFFFFF",
      "--k-topbar-bg":"#000000","--k-topbar-ink":"#FFFFFF","--k-canvas-bg":"#FFFFFF","--k-editor-bg":"#FFFFFF","--k-teal":"#E3000F",
      "--k-mast-size":"40px","--k-mast-weight":"800","--k-mast-sub-weight":"300","--k-mast-track":"-.035em","--k-mast-rule":"5px solid #000000","--k-mast-brand":"#E3000F",
      "--k-kick-size":"26px","--k-kick-weight":"800","--k-kick-case":"none","--k-kick-track":"-.02em","--k-kick-color":"#000000",
      "--k-kick-bar":"#E3000F","--k-kick-bar-w":"14px","--k-kick-bar-h":"14px","--k-kick-rule":"2px solid #000000","--k-kick-pad":"0 0 5px 0",
      "--k-title-weight":"800"
    },
    visual: SWISS_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"square", bg:"transparent", ink:"#9A9A9A", selBg:"#FFFFFF", selInk:"#000000", size:13, bold:true, font:SW_SANS } },
    page:   { canvas:{ bg:{ type:"color", color:"#FFFFFF", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    },
    // ── The Central House · Mint — black anchors (top bar, masthead band, sticker headings, table heads), mint only where it lights something up ──
    "tch": { name:"The Central House · Mint", dark:false, tokens:{
      "--k-bg":"#FFFFFF","--k-ink":"#111111","--k-mut":"#6E716B","--k-border":"#E3E6E0","--k-panel":"#FFFFFF","--k-rule":"#111111",
      "--k-track":"#EEF0EB","--k-radius":"18px","--k-font":TCH_FONT,
      "--k-good":"#00A86B","--k-good-soft":"#E3FAF1","--k-warn":"#F2B705","--k-warn-soft":"#FDF5D8","--k-bad":"#E4572E","--k-bad-soft":"#FCE7E1",
      "--k-accent":"#00B884","--k-accent-soft":"#E3FAF1","--k-brand":"#00F3A3","--k-brand-dark":"#111111",
      "--k-series-1":"#111111","--k-series-2":"#00D492","--k-series-3":"#0B7A5A","--k-series-4":"#F2C94C",
      "--k-series-5":"#E4572E","--k-series-6":"#8EC5E8","--k-series-7":"#D9B48F","--k-series-8":"#A3A6A0",
      "--k-heat-from":"#EEFBF5","--k-heat-to":"#00996B","--k-heat-mid":"#00F3A3","--k-cmp":"#D5D8D2","--k-pos":"#00A86B","--k-neg":"#E4572E",
      "--k-axis-line":"#C9CCC5","--k-axis-grid":"#EEF0EB","--k-axis-label":"#6E716B",
      "--k-grid":"#E9ECE6","--k-zebra":"#F8F9F6","--k-head-bg":"#111111","--k-head-ink":"#00F3A3","--k-total-bg":"#E3FAF1","--k-total-ink":"#111111",
      "--k-chip-bg":"#FFFFFF","--k-chip-ink":"#111111","--k-chip-border":"#D9DCD5","--k-chip-sel-bg":"#111111","--k-chip-sel-ink":"#00F3A3",
      "--k-topbar-bg":"#111111","--k-topbar-ink":"#FFFFFF","--k-canvas-bg":"#F4F5F1","--k-editor-bg":"#FFFFFF","--k-teal":"#00B884",
      // masthead = black rounded band with the TCH logo, section name in mint
      "--k-display-font":TCH_FONT,"--k-mast-bg":"#111111","--k-mast-pad":"14px 22px","--k-mast-r":"18px","--k-mast-align":"center","--k-mast-rule":"none",
      "--k-mast-logo-display":"inline-block","--k-mast-name-display":"none","--k-mast-ink":"#FFFFFF","--k-mast-sub":"#00F3A3","--k-mast-brand":"#00F3A3",
      "--k-mast-size":"24px","--k-mast-weight":"800","--k-mast-sub-weight":"700","--k-mast-track":"-.01em",
      // section headings = black "sticker" pills with a mint dot and mint caps
      "--k-kick-display":"inline-flex","--k-kick-w":"fit-content","--k-kick-bg":"#111111","--k-kick-r":"999px","--k-kick-pad":"7px 16px 7px 12px","--k-kick-rule":"none",
      "--k-kick-color":"#00F3A3","--k-kick-sub":"#C9CCC5","--k-kick-case":"uppercase","--k-kick-track":".08em","--k-kick-size":"12px","--k-kick-weight":"800",
      "--k-kick-bar":"#00F3A3","--k-kick-bar-w":"8px","--k-kick-bar-h":"8px","--k-kick-bar-r":"50%","--k-kick-gap":"9px",
      "--k-sec-color":"#111111","--k-sec-bar":"#00D492",
      "--k-title-font":TCH_FONT,"--k-title-weight":"700"
    },
    visual: TCH_VISUAL,
    chrome: { tabsPos:"top", tabStyle:{ shape:"pill", bg:"transparent", ink:"#B8BBB4", selBg:"#00F3A3", selInk:"#111111", size:13, bold:true, font:TCH_FONT } },
    page:   { canvas:{ bg:{ type:"color", color:"#F4F5F1", opacity:1 }, grid:{ show:false, size:20, color:"rgba(0,0,0,.04)" } } }
    }
  };

  window.BD_THEMES = { _default:"azul-beyondata", themes:THEMES };
})();
