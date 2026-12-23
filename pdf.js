(()=>{
  const COLUMNS=[
    {id:'bom',title:'O que ocorreu de bom?'},
    {id:'melhorar',title:'O que pode ser melhorado?'},
    {id:'acoes',title:'Próximos passos'},
    {id:'agradec',title:'Agradecimentos'}
  ];
  const COLORS={y:[255,243,168],p:[230,212,255],g:[201,242,213],o:[255,211,163],c:[196,236,242],k:[255,201,222]};
  function raffleResults(){
    return window.RetroRaffle?.getResults()||[];
  }
  function fileName(title){
    const safe=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase();
    return `reuniao-${safe||'caixa-review'}-${new Date().toISOString().slice(0,10)}.pdf`;
  }
  async function captureScreen(){
    if(typeof window.html2canvas!=='function')throw new Error('Captura do quadro indisponível.');
    document.body.classList.add('pdf-capture');
    try{
      if(document.fonts)await document.fonts.ready;
      await Promise.all(Array.from(document.images).map(image=>image.decode()));
      const width=Math.max(document.body.scrollWidth,document.documentElement.clientWidth);
      const height=Math.max(document.body.scrollHeight,document.documentElement.clientHeight);
      const canvas=await window.html2canvas(document.body,{
        backgroundColor:'#ffffff',useCORS:true,logging:false,imageTimeout:15000,
        scale:Math.min(1.5,Math.max(1,window.devicePixelRatio||1)),
        width,height,windowWidth:width,windowHeight:height,scrollX:0,scrollY:0
      });
      return {data:canvas.toDataURL('image/jpeg',0.92),width:canvas.width,height:canvas.height};
    }finally{document.body.classList.remove('pdf-capture')}
  }
  async function generate(state){
    if(!window.jspdf?.jsPDF)throw new Error('Gerador de PDF indisponível.');
    const truthParticipants=await window.RetroTruthGame.getDrawnParticipants();
    const screenshot=await captureScreen();
    const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
    const now=new Date();
    const date=now.toLocaleString('pt-BR');
    const totalVotes=state.cards.reduce((sum,card)=>sum+Number(card.votes||0),0);
    const totalReactions=state.cards.reduce((sum,card)=>sum+Object.values(card.reacts||{}).reduce((inner,count)=>inner+Number(count||0),0),0);
    const winners=raffleResults();
    let y=42;
    doc.setProperties({title:`Reunião — ${state.title}`,subject:'Relatório da reunião Caixa Review Board',creator:'Caixa Review Board'});
    function pageHeader(){
      doc.setFillColor(0,63,125);doc.rect(0,0,210,24,'F');
      doc.setFillColor(243,146,0);doc.rect(0,24,210,2,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(15);
      doc.text('CAIXA REVIEW BOARD',14,15);
    }
    function ensure(height){
      if(y+height>282){doc.addPage();pageHeader();y=36}
    }
    function section(title,count){
      ensure(16);doc.setFillColor(238,243,250);doc.roundedRect(12,y-6,186,11,2,2,'F');
      doc.setTextColor(0,63,125);doc.setFont('helvetica','bold');doc.setFontSize(12);
      doc.text(`${title} (${count})`,16,y+1);y+=13;
    }
    pageHeader();
    doc.setTextColor(29,43,58);doc.setFont('helvetica','bold');doc.setFontSize(20);
    const titleLines=doc.splitTextToSize(state.title,180);doc.text(titleLines,14,y);y+=titleLines.length*8+2;
    doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(80,96,116);
    doc.text(`Relatório gerado em ${date}`,14,y);y+=6;
    doc.text('Cards anônimos · conteúdo completo do quadro',14,y);y+=10;
    const stats=[
      ['CARDS',state.cards.length],
      ['VOTOS',totalVotes],
      ['REAÇÕES',totalReactions],
      ['PRÓXIMOS PASSOS',state.cards.filter(card=>card.col==='acoes').length]
    ];
    stats.forEach(([label,value],index)=>{
      const x=14+index*46;
      doc.setFillColor(238,243,250);doc.roundedRect(x,y,42,20,2,2,'F');
      doc.setTextColor(0,63,125);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(String(value),x+21,y+9,{align:'center'});
      doc.setFontSize(8);doc.text(label,x+21,y+15,{align:'center'});
    });
    y+=30;
    COLUMNS.forEach(column=>{
      const cards=state.cards.filter(card=>card.col===column.id).sort((a,b)=>b.votes-a.votes);
      section(column.title,cards.length);
      if(!cards.length){
        doc.setFont('helvetica','italic');doc.setFontSize(10);doc.setTextColor(110,120,135);
        doc.text('Nenhum card nesta categoria.',16,y);y+=9;return;
      }
      cards.forEach((card,index)=>{
        const lines=doc.splitTextToSize(card.text,164);
        const height=lines.length*5.3+12;
        ensure(height);
        doc.setFillColor(255,255,255);doc.setDrawColor(218,226,236);doc.roundedRect(14,y-4,182,height,2,2,'FD');
        const color=COLORS[card.color]||COLORS.y;doc.setFillColor(...color);doc.rect(14,y-4,4,height,'F');
        doc.setTextColor(29,43,58);doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(lines,23,y+2);
        doc.setTextColor(0,92,169);doc.setFont('helvetica','bold');doc.text(String(index+1),190,y+2);
        y+=height+4;
      });
      y+=4;
    });
    section('Sorteio do brinde',winners.length);
    if(!winners.length){
      doc.setFont('helvetica','italic');doc.setFontSize(10);doc.setTextColor(110,120,135);
      doc.text('Nenhum resultado de sorteio registrado neste navegador.',16,y);y+=9;
    }else{
      winners.forEach(person=>{
        ensure(8);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(29,43,58);
        doc.text(`• ${String(person.name)} — sorteado em ${String(person.drawn)}`,16,y);y+=7;
      });
    }
    y+=4;
    section('Sorteio da brincadeira',truthParticipants.length);
    if(!truthParticipants.length){
      doc.setFont('helvetica','italic');doc.setFontSize(10);doc.setTextColor(110,120,135);
      doc.text('Nenhum participante sorteado na rodada atual.',16,y);y+=9;
    }else{
      truthParticipants.forEach((name,index)=>{
        doc.setFont('helvetica','normal');doc.setFontSize(11);
        const lines=doc.splitTextToSize(`${index+1}. ${name}`,174);
        ensure(lines.length*5.3+3);doc.setTextColor(29,43,58);
        doc.text(lines,16,y);y+=lines.length*5.3+3;
      });
    }
    doc.addPage('a4','landscape');
    doc.setFillColor(0,63,125);doc.rect(0,0,297,22,'F');
    doc.setFillColor(243,146,0);doc.rect(0,22,297,2,'F');
    doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(15);
    doc.text('CAPTURA DO QUADRO AO FINAL DA REUNIÃO',14,14);
    const maxWidth=269,maxHeight=162;
    const imageScale=Math.min(maxWidth/screenshot.width,maxHeight/screenshot.height);
    const imageWidth=screenshot.width*imageScale,imageHeight=screenshot.height*imageScale;
    doc.addImage(screenshot.data,'JPEG',(297-imageWidth)/2,30,imageWidth,imageHeight,undefined,'FAST');
    const pages=doc.getNumberOfPages();
    for(let page=1;page<=pages;page++){
      doc.setPage(page);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(110,120,135);
      const pageWidth=doc.getPageWidth(page),pageHeight=doc.getPageHeight(page);
      doc.text('Caixa Review Board · Relatório da reunião',14,pageHeight-6);
      doc.text(`${page} / ${pages}`,pageWidth-14,pageHeight-6,{align:'right'});
    }
    return {blob:doc.output('blob'),fileName:fileName(state.title)};
  }
  function deliver(pdf){
    const file=new File([pdf.blob],pdf.fileName,{type:'application/pdf'});
    const touch=window.matchMedia?.('(pointer: coarse)').matches;
    if(touch&&navigator.canShare?.({files:[file]})){
      navigator.share({files:[file],title:pdf.fileName}).catch(()=>{});
      return;
    }
    const url=URL.createObjectURL(pdf.blob),link=document.createElement('a');
    link.href=url;link.download=pdf.fileName;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  window.RetroPdf={generate,deliver};
})();
