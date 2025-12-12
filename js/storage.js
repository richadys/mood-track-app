// storage.js
const LS_KEY = "mood_app_checkins_v2";
const LS_USER = "mood_app_user_v2";

export function loadCheckins(){
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch(e){ return []; }
}

export function saveCheckins(arr){
  localStorage.setItem(LS_KEY, JSON.stringify(arr));
}

export function loadUser(){
  try {
    const raw = localStorage.getItem(LS_USER);
    return raw ? JSON.parse(raw) : { name: "You", avatar: "images/default-avatar.png" };
  } catch(e){ return { name: "You", avatar: "images/default-avatar.png" }; }
}

export function saveUser(obj){
  localStorage.setItem(LS_USER, JSON.stringify(obj));
}
