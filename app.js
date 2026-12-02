import { closeMenuEntry, hasMenuEntry, isMenuEntryOpen, requestMenuEntry } from './assets/menu-access.mjs?v=20261202-platform';

import { changedMenus } from './assets/menu-updates.mjs';

(() => {
  'use strict';
  const app = document.querySelector('#app');
  const base = 'internal/';
  const views = ['intro','home','goals','archive','analysis','simulation'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let view = '', entering = false, entryTimer = null, touchStart = null, query = '';
  let manuallyPaused = false;
  let disposeVideo = null;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const external = (path, text, cls='') => `<a class="${cls}" href="${base}${path}">${text}</a>`;
  const sections = [
    {id:'goals',no:'01',name:'목표 설계',desc:'현재 내신과 수능 성적의 위치를 토대로 목표와 준비 방향을 설정할 수 있습니다.',meta:'수시 설계 · 정시 설계'},
    {id:'archive',no:'02',name:'입시 자료',desc:'공개된 중요 입시 정보와 데이터를 주제별로 한 번에 찾아보세요.',meta:'대학별 권장과목 등'},
    {id:'analysis',no:'03',name:'전형 분석',desc:'대학별 전형 기준과 학년도별 변화를 확인합니다.',meta:'29개 대학'},
    {id:'simulation',no:'04',name:'원서 접수 시뮬레이션',desc:'지원 조합을 비교하는 기능을 준비하고 있습니다.',meta:'준비 중'}
  ];
  const brand = () => '<img src="assets/compass.svg" alt="" width="40" height="40"><span>ATAA</span>';
  function intro() { return `<section class="entrance" aria-labelledby="page-title">
    <div class="entrance-top"><div class="header-inner"><a class="brand" href="#intro" aria-label="ATAA 입장 화면">${brand()}</a><span>AHNTIBODY'S ADMISSIONS ATLAS</span></div></div>
    <button class="entry-surface" id="enter" type="button" aria-label="캠퍼스 영상 전체 화면으로 보기">
      <span class="video-window"><img class="campus-poster" src="assets/library-poster.jpg" alt="" fetchpriority="high"><video id="campus-video" muted playsinline preload="metadata" poster="assets/library-poster.jpg" aria-hidden="true"><source src="assets/library-walk.mp4" type="video/mp4"></video><img class="library-still" src="assets/library-still.jpg" alt="">
      <span class="entrance-copy"><span class="intro-title" id="page-title" role="heading" aria-level="1" tabindex="-1"><span>학생 맞춤형</span><span>진학 지도 플랫폼</span></span></span><span class="enter-label">입장하기 <span aria-hidden="true">↗</span></span></span>
    </button>
    <button class="video-control" id="video-toggle" type="button" aria-controls="campus-video" aria-label="영상 재생"><span aria-hidden="true">▶</span></button>
    <div class="entrance-bottom"><button class="scroll-entry" id="scroll-entry" type="button">한 번 스크롤하거나 눌러서 입장 <span aria-hidden="true">↓</span></button><button id="about-button" type="button" aria-haspopup="dialog">사이트 소개 <span aria-hidden="true">＋</span></button></div>
    <p class="media-status" id="media-status" role="status"></p>
  </section><section id="home-panel" class="home-panel" aria-label="입시 메뉴 홈" hidden inert>${home(true)}</section>`; }
  const initialUpdates = [
    {key:'cuts', date:'2026-12-01', title:'주요대학 3개년 수시 등급컷 추가'},
    {key:'grades', date:'2026-10-29', title:'학기별 목표 성적 시뮬레이션 개편'},
    {key:'regular', date:'2026-10-23', title:'정시 성적 분석과 목표 설정 추가'}
  ];
  const feedKey = 'ataa-menu-updates-v2';
  const initialRevision = 'e1d238c201ec766a6e12b19559fc7fdd14b2b681';
  let lastRevision = initialRevision;
  let recentUpdates = initialUpdates;
  let lastCheck = 0;
  let checkingUpdates = false;
  try {
    const cached = JSON.parse(localStorage.getItem(feedKey));
    if (cached && /^[0-9a-f]{40}$/.test(cached.revision) && Array.isArray(cached.items) && cached.items.length === 3 &&
        cached.items.every(item => typeof item.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date))) {
      lastRevision = cached.revision;
      recentUpdates = cached.items;
      lastCheck = Number(cached.checked) || 0;
    }
  } catch {}
  function updateRows() {
    return recentUpdates.map(({date,title}) => `<div class="update-item" role="listitem"><time datetime="${escape(date)}">${escape(date.replaceAll('-','.'))}</time>${escape(title)}</div>`).join('');
  }
  async function checkRecentUpdates() {
    if (checkingUpdates || Date.now() - lastCheck < 300000) return;
    checkingUpdates = true;
    const api = 'https://api.github.com/repos/ahntibody87/admissions-atlas-next/commits';
    async function read(url) {
      const response = await fetch(url);
      if (!response.ok) throw new Error('feed unavailable');
      return response.json();
    }
    try {
      const items = [];
      const seen = new Set();
      let head;
      historyPages: for (let page = 1; ; page++) {
        const commits = await read(api+'?sha='+ (head || 'main') +'&per_page=50&page='+page);
        if (!commits.length) break;
        head ??= commits[0].sha;
        for (const {sha, commit, parents} of commits) {
          if (sha === lastRevision || sha === initialRevision) break historyPages;
          if (parents.length > 1) continue;
          const detail = await read(api+'/'+sha);
          const date = new Date(Date.parse(commit.committer.date)+9*3600000).toISOString().slice(0,10);
          for (const item of changedMenus(detail.files)) {
            if (seen.has(item.key)) continue;
            items.push({...item,date});
            seen.add(item.key);
            if (items.length === 3) break historyPages;
          }
        }
        if (commits.length < 50) break;
      }
      recentUpdates = [...items,...recentUpdates.filter(item => !seen.has(item.key))].slice(0,3);
      lastRevision = head || lastRevision;
      lastCheck = Date.now();
      const list = app.querySelector('.updates-list');
      if (list) list.innerHTML = updateRows();
      try { localStorage.setItem(feedKey,JSON.stringify({items:recentUpdates,checked:lastCheck,revision:lastRevision})); } catch {}
    } catch { /* Keep the latest available notices when GitHub is unreachable. */ }
    finally { checkingUpdates = false; }
  }
  const school = {name:'서초고', map:'assets/seocho-banpo-map.png', pinX:'57.03%', pinY:'77.02%'};
  function schoolLocation() {
    return `<aside class="school-location" aria-label="학교 안내">
      <div class="school-map" style="--map-x:${school.pinX};--map-y:${school.pinY}">
        <img src="${school.map}" width="1564" height="470" alt="반포 일대 한강과 학교 주변 지도">
        <span class="school-pin"><svg aria-hidden="true" viewBox="0 0 32 44"><path d="M16 42C12 36 1 23 1 16a15 15 0 0 1 30 0c0 7-11 20-15 26Z" fill="#1558ed" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="4.8" fill="white"/></svg><span>${school.name}</span></span>
      </div>
      <div class="school-copy"><p>진학 상담을 준비하는<br>${school.name} 선생님들을 위해</p><small>by 안영준(@ahntibody)</small></div>
    </aside>`;
  }
  function home(embedded=false) { return `<div class="page-wrap home-layout"><section class="home-intro"><div class="home-heading"><p class="eyebrow">AHNTIBODY'S ADMISSIONS ATLAS</p><h1 id="${embedded?'home-title':'page-title'}" tabindex="-1">필요한 입시 정보를<br>한곳에서 확인하세요.</h1><p class="lead">학생 맞춤형 진학 지도 플랫폼</p></div>${schoolLocation()}</section><section aria-labelledby="menu-title"><div class="section-top"><h2 id="menu-title">CONTENTS</h2><span>원하는 항목을 선택하세요</span></div><div class="menu-grid">${sections.map(s=>`<a class="menu-card" href="#${s.id}"><span class="index">${s.no}</span><h2>${s.name}</h2><p>${s.desc}</p><span class="card-end"><span${s.id==='simulation'?' class="soon"':''}>${s.meta}</span><b aria-hidden="true">↗</b></span></a>`).join('')}</div></section><section class="updates" aria-labelledby="updates-title"><h2 id="updates-title">최근 반영</h2><div class="updates-list" role="list">${updateRows()}</div></section></div>`; }

  // University initials preserved from the original ATAA directory.
  const universityCardCodes={"konkuk":"KU","kyungpook":"KNU","kyunghee":"KHU","keimyung":"KMU","korea":"KU","kookmin":"KMU","dankook":"DKU","dongguk":"DGU","pukyong":"PKNU","pusan":"PNU","sogang":"SGU","snu":"SNU","uos":"UOS","skku":"SKKU","sejong":"SJU","sookmyung":"SMU","soongsil":"SSU","yonsei":"YU","yeungnam":"YU","ewha":"EWHA","chonnam":"CNU","jbnu":"JBNU","chungang":"CAU","chungnam":"CNU","chungbuk":"CBNU","hufs":"HUFS","kmou":"KMOU","hanyang":"HYU","hongik":"HIU"};
  function heading(no, en, title, description, edition='') { return `<nav class="breadcrumb" aria-label="현재 위치"><a href="#home">홈</a><span aria-hidden="true">/</span><span>${title}</span></nav><section class="page-heading"><div><p class="eyebrow">${no} · ${en}</p><h1 id="page-title" tabindex="-1">${title}</h1><p>${description}</p></div>${edition?`<span class="edition">${edition}</span>`:''}</section>`; }
  function analysis() { return `<div class="page-wrap interior-page">${heading('03','ADMISSIONS ANALYSIS','전형 분석','대학별 전형 기준과 모집인원, 학년도별 변화를 정리합니다.<br>대학을 선택해 필요한 항목을 확인하세요.','2027 · 2028학년도')}<div class="directory-toolbar"><label class="search-field" for="university-search"><span>대학 검색</span><input type="search" id="university-search" placeholder="대학 이름으로 검색" autocomplete="off" value="${escape(query)}"></label><p class="result-count" id="result-count" role="status" aria-live="polite"></p></div><section id="university-list" class="university-grid" aria-label="대학 선택"></section><div class="data-note"><p>29개 대학의 2028학년도 전형과 2027학년도 대비 변화를 수록했습니다. 모집단위 표는 제공 자료의 핵심 전형 기준이며, 비교 범위와 학과 개편 기준은 각 대학 페이지에서 확인하세요.</p><span>자료 확인 2026.10.22</span></div></div>`; }
  function renderUniversities() {
    const normalize=s=>s.replace(/\s/g,'').toLowerCase();
    const found=window.ATAA_UNIVERSITIES.filter(u=>normalize(u.name+' '+u.alias).includes(normalize(query)));
    document.querySelector('#result-count').textContent=`${found.length} / ${window.ATAA_UNIVERSITIES.length}개 대학`;
    document.querySelector('#university-list').innerHTML=found.length?found.map(u=>external(`analysis/${u.slug}/`,`<div class="university-label"><span>${escape(u.campus)}</span><span>2028 + 전년 비교</span></div><div class="university-monogram" aria-hidden="true">${escape(universityCardCodes[u.slug])}</div><h2>${escape(u.name)}</h2><p>${u.slug==='konkuk'?'주요 변화 · 전형별 기준 · 수능 반영':'전형별 기준 · 수능 반영 · 학년도 비교'}<br>${u.count}개 모집단위의 인원과 증감</p><div class="card-bottom"><span>${escape(u.alias||u.name)} 자료 열기</span><span class="card-arrow" aria-hidden="true">→</span></div>`,'university-card')).join(''):'<p class="empty-result">검색 결과가 없습니다. 대학 이름을 다시 입력해 주세요.</p>';
  }
  function goals() { return `<div class="page-wrap interior-page">${heading('01','GOAL PLANNING','목표 설계','지금의 성적에서 다음 목표까지, 나만의 경로를 설계합니다.')}<section class="tool-list" aria-label="목표 설계 도구">${external('grades/','<div class="university-label"><span>EARLY ADMISSION</span><span>수시</span></div><h2>수시 설계</h2><p>내신 환산 분석기 · 목표 성적 시뮬레이션 · 내신 비교표.<br>남은 학기에 필요한 성적을 함께 살펴봅니다.</p><div class="card-bottom"><span>수시 설계 열기</span><span class="card-arrow" aria-hidden="true">→</span></div>','tool-card')}${external('regular/','<div class="university-label"><span>REGULAR ADMISSION</span><span>정시</span></div><h2>정시 설계</h2><p>원점수와 틀린 문제 개수를 활용한 전반적인 경향성을 통해서, 모의고사 성적 기준 현재 나의 위치를 확인하세요.</p><div class="card-bottom"><span>정시 설계 열기</span><span class="card-arrow" aria-hidden="true">→</span></div>','tool-card')}</section><div class="data-note"><p>현재 성적을 살펴본 뒤, 수시·정시 도구에서 목표와 준비 방향을 설정해 보세요.</p><span>도구 확인 2026.10.29</span></div></div>`; }
  function archive() { return `<div class="page-wrap interior-page">${heading('02','ARCHIVE','입시 자료','모집요강과 전형 자료를 출처·학년도와 함께 정리합니다.<br>필요한 자료와 기준을 한곳에서 찾아보세요.','출처 · 학년도별 기록')}<section aria-labelledby="resource-title"><div class="collection-heading"><h2 id="resource-title">수록 자료</h2><span>2개</span></div><div class="tool-list">${external('archive/subjects/','<div class="university-label"><span>과목 선택 안내</span><span>2028</span></div><div class="resource-number" aria-hidden="true">01</div><h2>대학별 권장과목 찾기</h2><p>47개 대학의 모집단위별 핵심과목, 권장과목을 한 눈에 비교하고 검색하세요.</p><div class="card-bottom"><span>자료 열기</span><span class="card-arrow" aria-hidden="true">→</span></div>','tool-card')}${external('archive/cuts/','<div class="university-label"><span>수시 입시결과</span><span>2023–2025</span></div><div class="resource-number" aria-hidden="true">02</div><h2>주요대학 3개년 수시 등급컷</h2><p>대학별 전형과 모집단위의 3개년 등급컷을 확인하세요.</p><div class="card-bottom"><span>자료 열기</span><span class="card-arrow" aria-hidden="true">→</span></div>','tool-card')}</div></section><div class="data-note"><p>대학별 전형 기준과 모집인원 비교는 <a href="#analysis">전형 분석</a>에서 확인할 수 있습니다.</p><span>자료 확인 2026.12.01</span></div></div>`; }
  function simulation() { return `<div class="page-wrap interior-page">${heading('04','APPLICATION SIMULATION','원서 접수 시뮬레이션','지원 조합을 비교하는 기능을 준비하고 있습니다.')}<section class="simulation-empty"><span class="soon">준비 중</span><h2>원서 접수 시뮬레이션</h2><p>수시 등급컷과 정시 배치표 등을 참고해<br>지원 조합을 직접 비교하는 기능을 준비하고 있습니다.<br>아직 원서 입력과 합격 가능성 계산은 제공하지 않습니다.</p><a class="simple-link" href="#analysis">먼저 대학별 전형 살펴보기 →</a></section></div>`; }

  const renderers={intro,home,analysis,goals,archive,simulation};
  const header=document.querySelector('.site-header');
  const dialog=document.querySelector('#about-dialog');
  let stage='portrait', readyAt=0, finishExpansion=null, touchConsumed=false, scrollLockUntil=0;
  function closeMenu() {
    document.querySelector('#site-nav').classList.remove('open');
    document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
  }
  function syncNavigation() {
    const landing=document.querySelector('.entrance');
    if(landing&&stage==='home'&&Math.abs(window.scrollY-document.querySelector('#home-panel').offsetTop)<1)scrollLockUntil=0;
    const progress=landing?Math.max(0,Math.min(1,window.scrollY/landing.offsetHeight)):1;
    const visible=!landing||stage!=='portrait';
    header.style.setProperty('--nav-opacity',visible?1:0);
    header.style.setProperty('--nav-background',landing?(.56+.44*progress):1);
    header.inert=!visible;
    document.querySelectorAll('#site-nav a').forEach(a=>{a.removeAttribute('aria-current');if(a.hash===`#${view}`)a.setAttribute('aria-current','page');});
  }
  function render(shouldFocus=true) {
    clearTimeout(entryTimer);finishExpansion=null;entering=false;touchStart=null;touchConsumed=false;scrollLockUntil=0;
    disposeVideo?.(); disposeVideo = null;
    document.body.classList.remove('entering','expanded','landing-ready');
    const hash=location.hash.slice(1);view=views.includes(hash)?hash:'intro';
    stage=view==='intro'?'portrait':'home';
    document.body.dataset.view=view;document.body.dataset.stage=stage;
    document.body.classList.toggle('landing-session',view==='intro');
    app.innerHTML=renderers[view]();
    if (app.querySelector('.updates-list')) checkRecentUpdates();
    document.title=`ATAA · ${view==='intro'?'입장':view==='home'?'대입 나침반':sections.find(s=>s.id===view).name}`;
    closeMenu();
    if(view==='analysis') {renderUniversities();document.querySelector('#university-search').addEventListener('input',e=>{query=e.target.value;renderUniversities();});}
    if(view==='intro') {
      document.querySelector('#enter').addEventListener('click',()=>stage==='expanded'||stage==='home'?goHome():enter());
      document.querySelector('#scroll-entry').addEventListener('click',()=>stage==='expanded'||stage==='home'?goHome():enter());
      document.querySelector('#about-button').addEventListener('click',()=>dialog.showModal());
      setupVideo();
    }
    window.scrollTo({top:0,behavior:'instant'});syncNavigation();
    if(shouldFocus)document.querySelector('#page-title').focus({preventScroll:true});
  }
  function setupVideo() {
    const video = document.querySelector('#campus-video');
    const frame = video.closest('.video-window');
    const toggle = document.querySelector('#video-toggle');
    const status = document.querySelector('#media-status');
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    let holding = false;
    let onScreen = true;
    let userRequested = false;

    function syncButton() {
      const playing = !holding && !video.paused;
      const name = holding ? '영상 다시 재생' : (playing ? '영상 일시정지' : '영상 재생');
      toggle.setAttribute('aria-label', name);
      toggle.title = name;
      toggle.textContent = playing ? 'Ⅱ' : '▶';
    }
    function updatePlayback() {
      if (holding) return;
      if (document.hidden || !onScreen || manuallyPaused || (motion.matches && !userRequested)) {
        video.pause();
      } else {
        video.play().then(() => { status.textContent = ''; }).catch(syncButton);
      }
      syncButton();
    }
    video.addEventListener('loadeddata', () => video.classList.add('ready'), options);
    video.addEventListener('ended', () => {
      holding = true;
      frame.classList.add('library-hold');
      syncButton();
    }, options);
    video.addEventListener('play', syncButton, options);
    video.addEventListener('pause', syncButton, options);
    const failed = () => {
      video.hidden = true;
      toggle.disabled = true;
      status.textContent = '영상 표지를 눌러 입장할 수 있습니다.';
    };
    video.addEventListener('error', failed, options);
    video.querySelector('source').addEventListener('error', failed, options);
    toggle.addEventListener('click', () => {
      manuallyPaused = !holding && !video.paused;
      if (holding) {
        holding = false;
        video.currentTime = 0;
        frame.classList.remove('library-hold');
      }
      userRequested = !manuallyPaused;
      updatePlayback();
    }, options);
    motion.addEventListener('change', () => { userRequested = false; updatePlayback(); }, options);
    document.addEventListener('visibilitychange', updatePlayback, options);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updatePlayback();
    });
    observer.observe(frame);
    disposeVideo = () => {
      observer.disconnect();
      listeners.abort();
      video.pause();
    };
    updatePlayback();
  }
  function enter() {
    if(stage!=='portrait'||entering||dialog.open)return;
    entering=true;stage='expanding';document.body.dataset.stage=stage;
    const frame=document.querySelector('.video-window');frame.getBoundingClientRect();
    document.body.classList.add('entering');syncNavigation();
    const finish=()=>{
      if(stage!=='expanding')return;
      clearTimeout(entryTimer);finishExpansion=null;entering=false;stage='expanded';readyAt=performance.now()+450;
      document.body.dataset.stage=stage;document.body.classList.add('expanded','landing-ready');
      const panel=document.querySelector('#home-panel');panel.hidden=false;panel.inert=false;
      document.querySelector('#enter').setAttribute('aria-label','입시 메뉴로 이동');
      document.querySelector('#scroll-entry').innerHTML='아래로 스크롤해 메뉴 보기 <span aria-hidden="true">↓</span>';
      syncNavigation();
    };
    finishExpansion=finish;
    if(motion.matches){finish();return;}
    const onEnd=e=>{if(e.target===frame&&e.propertyName==='width'){frame.removeEventListener('transitionend',onEnd);finish();}};
    frame.addEventListener('transitionend',onEnd);
    entryTimer=setTimeout(()=>{frame.removeEventListener('transitionend',onEnd);finish();},1400);
  }
  function goHome() {
    if((stage!=='expanded'&&!(stage==='home'&&document.querySelector('.entrance')))||dialog.open)return;
    stage='home';view='home';document.body.dataset.stage=stage;document.body.dataset.view='home';
    document.title='ATAA · 대입 나침반';scrollLockUntil=motion.matches?0:performance.now()+900;
    // Preserve the exact video element and its playback position while scrolling.
    history.replaceState(null,'','#home');
    const panel=document.querySelector('#home-panel');
    window.scrollTo({top:panel.offsetTop,behavior:motion.matches?'instant':'smooth'});
    document.querySelector('#home-title').focus({preventScroll:true});
  }
  document.querySelector('.menu-toggle').addEventListener('click',e=>{const open=document.querySelector('#site-nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open));});
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();if(stage==='expanded')goHome();else(document.querySelector('#home-title')||document.querySelector('#page-title')).focus();});
  function route(shouldFocus = true) {
    closeMenuEntry();
    const section = sections.find(({ id }) => location.hash === '#' + id);
    if (section && !hasMenuEntry()) {
      history.replaceState(null, '', '#' + (view || 'home'));
      if (!view) render(false);
      requestMenuEntry(section.name, () => { location.hash = section.id; });
      return;
    }
    if(location.hash==='#home'&&document.querySelector('.entrance')&&stage==='expanded')goHome();
    else render(shouldFocus);
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const section = sections.find(({ id }) => link?.hash === '#' + id);
    if (!section || hasMenuEntry()) return;
    event.preventDefault();
    if (link.closest('#site-nav.open')) document.querySelector('.menu-toggle').focus();
    closeMenu();
    requestMenuEntry(section.name, () => { location.hash = section.id; });
  });
  window.addEventListener('hashchange', () => route());
  window.addEventListener('scroll',syncNavigation,{passive:true});
  window.addEventListener('resize',syncNavigation,{passive:true});
  window.addEventListener('wheel',e=>{
    if(dialog.open||isMenuEntryOpen()||e.ctrlKey||e.deltaY<=0)return;
    if(stage==='home'&&performance.now()<scrollLockUntil){e.preventDefault();return;}
    if(stage==='portrait'||stage==='expanding'){e.preventDefault();enter();return;}
    if(stage==='expanded'){
      e.preventDefault();const now=performance.now();
      // Inertial events from the first gesture must not trigger the second step.
      if(now<readyAt){readyAt=Math.max(readyAt,now+180);return;}
      goHome();
    }
  },{passive:false});
  app.addEventListener('touchstart',e=>{touchConsumed=false;touchStart=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
  app.addEventListener('touchmove',e=>{
    if(touchConsumed){e.preventDefault();return;}
    if(dialog.open||isMenuEntryOpen()||!touchStart||e.touches.length!==1||!['portrait','expanding','expanded'].includes(stage))return;
    const dy=touchStart.y-e.touches[0].clientY,dx=touchStart.x-e.touches[0].clientX;
    if(dy>25&&dy>Math.abs(dx)){e.preventDefault();const current=stage;touchStart=null;touchConsumed=true;if(current==='expanded')goHome();else enter();}
  },{passive:false});
  for(const type of ['touchend','touchcancel'])app.addEventListener(type,()=>{touchStart=null;touchConsumed=false;},{passive:true});
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')closeMenu();
    if(dialog.open||isMenuEntryOpen())return;
    if(['ArrowDown','PageDown',' ','Enter'].includes(e.key)&&(!e.target.closest('button,a,input,select,textarea')||e.target.id==='page-title'||e.target.id==='enter')){
      if(stage==='portrait'||stage==='expanding'){e.preventDefault();enter();}
      else if(stage==='expanded'){e.preventDefault();goHome();}
    }
  });
  motion.addEventListener('change',()=>{if(motion.matches){document.querySelector('video')?.pause();finishExpansion?.();}});
  route(false);
})();
