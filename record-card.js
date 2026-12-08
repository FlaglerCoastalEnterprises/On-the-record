/* On The Record — record cards (Wave B-1).
   Reads the permanent-record fields the daily pipeline emits on week items
   (data/weeks/*.json) and renders the citable footer on story cards:
   the permanent ID, the publication date, and the latest status from
   status_history — plus a Copy citation button (the record-export shape:
   ID, headline, board, source + URL, checked line).
   Rules: only items carrying an `id` get a footer (pre-cutover items are
   grandfathered — no backfill, no inference). `draft: true` never renders.
   Week JSONs are the source; the page's embeds are not touched. */
(function(){
  "use strict";
  var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function fmtDate(iso){
    var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||""));
    if(!m) return String(iso||"");
    return MONTHS[parseInt(m[2],10)-1]+" "+parseInt(m[3],10)+", "+m[1];
  }
  function cap(s){ return String(s||"").charAt(0).toUpperCase()+String(s||"").slice(1); }

  var byKey={};      /* "weekId|facilityId" -> record */
  var byId={};       /* permanent id -> record */
  var labelToWeek={};/* archive label -> week id */
  var currentWeekId=null;
  var loaded=false;

  function indexWeek(week){
    if(!week||!Array.isArray(week.items)) return;
    week.items.forEach(function(it){
      if(!it||!it.id||it.facilityId==null) return;
      var rec={
        id:it.id, type:it.type, publication_date:it.publication_date,
        headline:it.headline, board:it.board,
        sourceName:it.sourceName, sourceUrl:it.sourceUrl,
        checked:it.checked, storyDate:it.storyDate,
        status_history:it.status_history||[], dates:it.dates||{},
        corrections:it.corrections||[], weekId:week.id,
        /* Addendum 3 (Dec. 8, 2026): the registry collects the instrument
           (shared footer + citation) and the figures (the map card's record
           block renders them from the registry, never from the payload). */
        instrument:it.instrument||null, figures:it.figures||[]
      };
      byKey[week.id+"|"+it.facilityId]=rec;
      byId[it.id]=rec;
    });
  }

  var ready=fetch("/data/weeks/index.json",{cache:"no-store"})
    .then(function(r){ if(!r.ok) throw new Error("weeks index "+r.status); return r.json(); })
    .then(function(idx){
      var list=Array.isArray(idx)?idx:[];
      list.forEach(function(w){
        if(w&&w.current) currentWeekId=w.id;
        if(w&&w.label&&w.id) labelToWeek[w.label]=w.id;
      });
      return Promise.all(list.map(function(w){
        if(!w||!w.file) return null;
        return fetch("/data/weeks/"+w.file,{cache:"no-store"})
          .then(function(r){ return r.ok?r.json():null; })
          .then(function(data){ if(data) indexWeek({id:w.id,items:(data.items||data)}); })
          .catch(function(){ /* one week failing must not block the rest */ });
      }));
    })
    .catch(function(){ /* offline or index missing: cards render without footers */ })
    .then(function(){ loaded=true; });

  function latestStatus(rec){
    var h=rec.status_history||[];
    if(!h.length) return null;
    var last=h[h.length-1];
    return {status:last.status, date:last.date, source_url:last.source_url};
  }

  function citation(rec){
    var lines=[];
    lines.push("\u201C"+(rec.headline||"")+"\u201D");
    lines.push((rec.board||"On The Record")+" \u2014 On The Record");
    lines.push("Record "+rec.id+".");
    var st=latestStatus(rec);
    var pub="Published "+fmtDate(rec.publication_date)+".";
    if(st) pub+=" Status: "+cap(st.status)+" "+fmtDate(st.date)+".";
    lines.push(pub);
    /* Addendum 3 (Dec. 8, 2026): the schema's citation line is
       "title · body · date · instrument # · permanent URL" — the shipped
       citation omitted the instrument number. Rendered only where the
       record carries one; the permanent-URL element stays out until the
       per-story citable-URL project lands. */
    if(rec.instrument){
      var ins=(rec.instrument.type||"")+(rec.instrument.number?" "+rec.instrument.number:"");
      if(rec.instrument.action_date) ins+=", "+fmtDate(rec.instrument.action_date);
      if(ins) lines.push("Instrument: "+ins+".");
    }
    if(rec.sourceName||rec.sourceUrl){
      lines.push("Source: "+(rec.sourceName||"")+(rec.sourceUrl?" \u2014 "+rec.sourceUrl:""));
    }
    if(rec.checked) lines.push("Checked "+rec.checked+".");
    return lines.join("\n");
  }

  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  function footerHTML(rec){
    var st=latestStatus(rec);
    var html='<span class="card-meta record-meta">Record <b>'+esc(rec.id)+'</b> \u00B7 Published '+esc(fmtDate(rec.publication_date));
    if(st) html+=' \u00B7 '+esc(cap(st.status))+' '+esc(fmtDate(st.date));
    /* Addendum 3 (Dec. 8, 2026): the instrument number joins the footer
       line, only where the record carries one. */
    if(rec.instrument&&(rec.instrument.type||rec.instrument.number)){
      html+=' \u00B7 '+esc((rec.instrument.type||"")+(rec.instrument.number?" "+rec.instrument.number:""));
    }
    html+='</span> <button type="button" class="record-copy" data-record-copy="'+esc(rec.id)+'">Copy citation</button>';
    html+=' <a href="#corrections" class="record-corr">Corrections to this record</a>';
    return html;
  }

  function copyCitation(btn){
    var rec=byId[btn.getAttribute("data-record-copy")];
    if(!rec) return;
    var text=citation(rec);
    var done=function(){ btn.textContent="Copied"; setTimeout(function(){ btn.textContent="Copy citation"; },2000); };
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done,function(){ fallbackCopy(text,done); });
    } else fallbackCopy(text,done);
  }
  function fallbackCopy(text,done){
    var ta=document.createElement("textarea");
    ta.value=text; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); done(); }catch(e){ /* leave button unchanged */ }
    document.body.removeChild(ta);
  }

  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest?e.target.closest("[data-record-copy]"):null;
    if(b) copyCitation(b);
  });

  window.OTRRecords={
    ready:ready,
    isLoaded:function(){ return loaded; },
    currentWeekId:function(){ return currentWeekId; },
    lookup:function(weekId,facilityId){
      if(!weekId||facilityId==null) return null;
      return byKey[weekId+"|"+facilityId]||null;
    },
    lookupByLabel:function(label,facilityId){
      return this.lookup(labelToWeek[label]||null,facilityId);
    },
    byId:function(id){ return byId[id]||null; },
    citation:citation,
    footerHTML:footerHTML
  };
})();
