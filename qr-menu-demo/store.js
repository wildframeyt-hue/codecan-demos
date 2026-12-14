// Shared order store — syncs across tabs/windows on the same device
const STORE_KEY = 'qrmenu_orders_v1';
function loadOrders(){ try{ return JSON.parse(localStorage.getItem(STORE_KEY))||[] }catch(e){ return [] } }
function saveOrders(o){ localStorage.setItem(STORE_KEY, JSON.stringify(o)); try{ bc.postMessage('update') }catch(e){} }
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('qrmenu') : null;
function onOrdersChange(fn){
  window.addEventListener('storage', e=>{ if(e.key===STORE_KEY) fn(loadOrders()) });
  if(bc) bc.onmessage = ()=>fn(loadOrders());
}
function beep(freq=880, dur=0.18){
  try{
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value=freq; o.type='sine'; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+dur);
    o.start(); o.stop(ctx.currentTime+dur);
  }catch(e){}
}
const MENU = [
 {id:1,name:'Chicken Karahi (Half)',price:1450,cat:'Karahi',img:'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&q=80',desc:'Desi ghee, fresh adrak, hari mirch'},
 {id:2,name:'Mutton Karahi (Half)',price:2350,cat:'Karahi',img:'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80',desc:'Slow cooked, tomato base'},
 {id:3,name:'Chicken Biryani',price:450,cat:'Rice',img:'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',desc:'Sindhi style, raita + salad'},
 {id:4,name:'Chicken Tikka (Leg)',price:380,cat:'BBQ',img:'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=600&q=80',desc:'Charcoal grilled'},
 {id:5,name:'Malai Boti (8 pc)',price:850,cat:'BBQ',img:'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80',desc:'Creamy, melt in mouth'},
 {id:6,name:'Seekh Kabab (4 pc)',price:650,cat:'BBQ',img:'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80',desc:'Beef, charcoal smoke'},
 {id:7,name:'Dal Mash Fry',price:550,cat:'Karahi',img:'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&q=80',desc:'Butter tarka'},
 {id:8,name:'Garlic Naan',price:120,cat:'Bread',img:'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80',desc:'Tandoor fresh'},
 {id:9,name:'Mint Margarita',price:300,cat:'Drinks',img:'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=600&q=80',desc:'Fresh mint, soda'},
 {id:10,name:'Kheer',price:280,cat:'Dessert',img:'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80',desc:'Thandi, pista upar'},
];
const fmt = n => 'Rs. ' + n.toLocaleString('en-PK');

// Editable menu — chef edits sync to customer menu
const MENU_KEY = 'qrmenu_menu_v1';
function loadMenu(){
  try{ const m = JSON.parse(localStorage.getItem(MENU_KEY)); if(m && m.length) return m; }catch(e){}
  return MENU;
}
function saveMenu(m){ localStorage.setItem(MENU_KEY, JSON.stringify(m)); try{ bc.postMessage('menu') }catch(e){} }
function onMenuChange(fn){
  window.addEventListener('storage', e=>{ if(e.key===MENU_KEY) fn(loadMenu()) });
  if(bc) bc.addEventListener('message', e=>{ if(e.data==='menu') fn(loadMenu()) });
}
