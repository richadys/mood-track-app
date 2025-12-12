// settings.js
import { loadUser, saveUser } from './storage.js';

const settingsModal = document.getElementById("settingsModal");
const openSettings = document.getElementById("openSettings");
const closeSettings = document.getElementById("closeSettings");
const saveSettings = document.getElementById("saveSettings");
const nameInput = document.getElementById("nameInput");
const avatarInput = document.getElementById("avatarInput");
const avatarPreview = document.getElementById("settingsAvatarPreview");
const avatarImgMain = document.getElementById("avatarImg");
const userNameEl = document.getElementById("userName");

let user = loadUser();

function openModal(){
  settingsModal.setAttribute("aria-hidden","false");
  nameInput.value = user.name || "";
  avatarPreview.src = user.avatar || "images/default-avatar.png";
  nameInput.focus();
}
function closeModal(){
  settingsModal.setAttribute("aria-hidden","true");
}

openSettings.addEventListener("click", openModal);
closeSettings && closeSettings.addEventListener("click", closeModal);

avatarInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => { avatarPreview.src = reader.result; };
  reader.readAsDataURL(file);
});

saveSettings.addEventListener("click", () => {
  const newName = (nameInput.value || "You").trim();
  const newAvatar = avatarPreview.src || "images/default-avatar.png";
  user = { ...user, name: newName, avatar: newAvatar };
  saveUser(user);
  avatarImgMain.src = user.avatar;
  userNameEl.textContent = user.name;
  closeModal();
});
