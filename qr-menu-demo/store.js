// Shared order store — real-time sync across DIFFERENT phones via MQTT (free public broker)
const STORE_KEY = 'qrmenu_orders_v1';
const MENU_KEY = 'qrmenu_menu_v2';
const TOPIC_BASE = 'codecan/qrmenu/spiceroute-x7k2';
let orderListeners = [], menuListeners = [];
let lastOrdersPayload = '', lastMenuPayload = '';

function loadOrders(){ try{ return JSON.parse(localStorage.getItem(STORE_KEY))||[] }catch(e){ return [] } }
function loadMenu(){
  try{ const m = JSON.parse(localStorage.getItem(MENU_KEY)); if(m && m.length) return m; }catch(e){}
  return MENU;
}
let mqttClient = null;
let pendingPublish = {}; // topic -> payload saved before connection was ready
function mqttPublish(topic, payload){
  if(mqttClient && mqttClient.connected) mqttClient.publish(topic, payload, {retain:true, qos:1});
  else pendingPublish[topic] = payload; // flushed on connect, so an early order is never lost
}
function syncPill(state){
  let el = document.getElementById('syncPill');
  if(!el){
    el = document.createElement('div'); el.id = 'syncPill';
    el.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:99;background:rgba(20,20,24,.92);color:#fff;font:700 12px -apple-system,Segoe UI,Roboto,sans-serif;padding:7px 12px;border-radius:99px;border:1px solid rgba(255,255,255,.18)';
    (document.body || document.documentElement).appendChild(el);
  }
  el.textContent = state === 'on' ? '🟢 Live sync ON' : '🟡 Sync connect ho raha hai…';
}
function saveOrders(o){
  const payload = JSON.stringify(o);
  lastOrdersPayload = payload;
  localStorage.setItem(STORE_KEY, payload);
  mqttPublish(TOPIC_BASE + '/orders', payload);
}
function saveMenu(m){
  const payload = JSON.stringify(m);
  lastMenuPayload = payload;
  localStorage.setItem(MENU_KEY, payload);
  mqttPublish(TOPIC_BASE + '/menu', payload);
}
function onOrdersChange(fn){ orderListeners.push(fn); }
function onMenuChange(fn){ menuListeners.push(fn); }

let mqttFallbackTried = false;
function connectSync(){
  syncPill('off');
  if(typeof mqtt === 'undefined'){
    // CDN blocked/slow: try the backup CDN once, keep waiting either way
    if(!mqttFallbackTried){
      mqttFallbackTried = true;
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js';
      document.head.appendChild(s);
    }
    setTimeout(connectSync, 500); return;
  }
  mqttClient = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
    clientId: 'codecan-' + Math.random().toString(16).slice(2,10),
    clean: true, reconnectPeriod: 2000
  });
  mqttClient.on('connect', ()=>{
    syncPill('on');
    mqttClient.subscribe(TOPIC_BASE + '/orders', {qos:1});
    mqttClient.subscribe(TOPIC_BASE + '/menu', {qos:1});
    // flush anything saved before the connection was ready (e.g. a fast order).
    // Never auto-publish stale localStorage: it would resurrect old/reset orders.
    Object.keys(pendingPublish).forEach(topic=>{
      mqttClient.publish(topic, pendingPublish[topic], {retain:true, qos:1});
      delete pendingPublish[topic];
    });
  });
  mqttClient.on('close', ()=>syncPill('off'));
  mqttClient.on('offline', ()=>syncPill('off'));
  mqttClient.on('message', (topic, msg)=>{
    const payload = msg.toString();
    if(topic.endsWith('/orders') && payload !== lastOrdersPayload){
      lastOrdersPayload = payload;
      localStorage.setItem(STORE_KEY, payload);
      try{ const o = JSON.parse(payload); orderListeners.forEach(fn=>fn(o)); }catch(e){}
    }
    if(topic.endsWith('/menu') && payload !== lastMenuPayload){
      lastMenuPayload = payload;
      localStorage.setItem(MENU_KEY, payload);
      try{ const m = JSON.parse(payload); menuListeners.forEach(fn=>fn(m)); }catch(e){}
    }
  });
}
// same-device tab sync — registered immediately, independent of MQTT/CDN
window.addEventListener('storage', e=>{
  if(e.key===STORE_KEY) orderListeners.forEach(fn=>fn(loadOrders()));
  if(e.key===MENU_KEY) menuListeners.forEach(fn=>fn(loadMenu()));
});
connectSync();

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
 {id:1,name:'Chicken Karahi (Half)',price:1450,cat:'Karahi',img:'img/1.jpg',desc:'Desi ghee, fresh adrak, hari mirch'},
 {id:2,name:'Mutton Karahi (Half)',price:2350,cat:'Karahi',img:'img/2.jpg',desc:'Slow cooked, tomato base'},
 {id:3,name:'Chicken Biryani',price:450,cat:'Rice',img:'img/3.jpg',desc:'Sindhi style, raita + salad'},
 {id:4,name:'Chicken Tikka (Leg)',price:380,cat:'BBQ',img:'img/4.jpg',desc:'Charcoal grilled'},
 {id:5,name:'Malai Boti (8 pc)',price:850,cat:'BBQ',img:'img/5.jpg',desc:'Creamy, melt in mouth'},
 {id:6,name:'Seekh Kabab (4 pc)',price:650,cat:'BBQ',img:'img/6.jpg',desc:'Beef, charcoal smoke'},
 {id:7,name:'Dal Mash Fry',price:550,cat:'Karahi',img:'img/7.jpg',desc:'Butter tarka'},
 {id:8,name:'Garlic Naan',price:120,cat:'Bread',img:'img/8.jpg',desc:'Tandoor fresh'},
 {id:9,name:'Mint Margarita',price:300,cat:'Drinks',img:'img/9.jpg',desc:'Fresh mint, soda'},
 {id:10,name:'Kheer',price:280,cat:'Dessert',img:'img/10.jpg',desc:'Thandi, pista upar'},
];
const fmt = n => 'Rs. ' + n.toLocaleString('en-PK');
