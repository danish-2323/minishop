/* ===========================
   SCHOOLMART – app.js (Enhanced)
   Firebase Auth + Firestore + Razorpay
   =========================== */

// ─── FIREBASE CONFIG ──────────────────────────────────────────────────────────
// NOTE: Replace with your actual Firebase project config from:
// console.firebase.google.com → Project Settings → Your Apps → Web App → Config
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  sendPasswordResetEmail, updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection,
  query, where, getDocs, orderBy, serverTimestamp, arrayUnion
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ── REPLACE THIS CONFIG WITH YOUR FIREBASE PROJECT DETAILS ──
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCBprOI9G14MgzeQW9fSfV4w_5xGt2EYDM",
  authDomain: "minishop-23.firebaseapp.com",
  projectId: "minishop-23",
  storageBucket: "minishop-23.firebasestorage.app",
  messagingSenderId: "259546795520",
  appId: "1:259546795520:web:e651cfaf876e184e4612e5",
  measurementId: "G-41WTTHMNQD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
// ─────────────────────────────────────────────────────────────

let app, auth, db, googleProvider;
let firebaseReady = false;

// Try to initialize Firebase (graceful fallback if config not set)
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  firebaseReady = !firebaseConfig.apiKey.includes('DEMO');
} catch(e) {
  console.warn('Firebase not configured – using local mode', e);
}

// ─── RAZORPAY CONFIG ──────────────────────────────────────────────────────────
// Sign up free at https://razorpay.com → Dashboard → API Keys → Test Mode Key
const RAZORPAY_KEY = "rzp_test_REPLACE_WITH_YOUR_KEY"; // Replace with your Razorpay key

// ─── PRODUCT DATA ─────────────────────────────────────────────────────────────
const PRODUCTS = [
  { id:1, name:"SpaceX Galaxy Backpack", category:"school-bag", emoji:"🎒", price:899, mrp:1499, rating:4.8, reviews:2341, badge:"sale", isNew:false, colors:["#1a237e","#c62828","#2e7d32"], description:"Ergonomic backpack with NASA-inspired design. Features padded shoulder straps, 35L capacity, laptop sleeve and rain cover.", features:["35L Capacity","Laptop Sleeve","Waterproof","Padded Straps","Rain Cover"] },
  { id:2, name:"Wildcraft Turbo Trolley", category:"school-bag", emoji:"🧳", price:1499, mrp:2199, rating:4.6, reviews:1120, badge:"hot", isNew:false, colors:["#000","#1565c0","#880e4f"], description:"Smooth-rolling trolley bag with telescopic handle. Dual compartments for ultimate organisation.", features:["Trolley Design","20L Main","Padded Bag","USB Port","Waterproof"] },
  { id:3, name:"Dino Roar Kids Bag", category:"school-bag", emoji:"🦕", price:499, mrp:799, rating:4.9, reviews:3890, badge:"best", isNew:false, colors:["#388e3c","#f57f17","#1976d2"], description:"Super cute dinosaur themed bag perfect for nursery and primary school kids. Lightweight and adorable!", features:["12L Capacity","Chest Strap","Ergonomic","Lightweight","Cartoon Design"] },
  { id:4, name:"ProGear Scholar XL", category:"school-bag", emoji:"🎒", price:1199, mrp:1699, rating:4.5, reviews:892, badge:"new", isNew:true, colors:["#37474f","#bf360c","#1b5e20"], description:"Professional scholar bag with multiple compartments. Perfect for high school and college students.", features:["45L Capacity","USB Charging","Anti-theft","Rain Cover","15.6\" Laptop Pocket"] },
  { id:5, name:"Rainbow Unicorn Backpack", category:"school-bag", emoji:"🌈", price:699, mrp:999, rating:4.7, reviews:2105, badge:"sale", isNew:false, colors:["#e91e63","#9c27b0","#00bcd4"], description:"Magical unicorn themed backpack girls absolutely love! Iridescent holographic design that shimmers.", features:["22L Capacity","Pencil Pouch","Padded Back","Reflective Strip","Side Pockets"] },
  { id:6, name:"Camo Tactic Sports Bag", category:"school-bag", emoji:"🎽", price:799, mrp:1299, rating:4.4, reviews:567, badge:null, isNew:false, colors:["#33691e","#4e342e","#37474f"], description:"Military-inspired camo bag. Ultra durable fabric with multiple utility pockets. Great for sports and school!", features:["30L Capacity","PE Kit Pocket","Water Resistant","Ventilated Back","Bottle Holder"] },
  { id:7, name:"FreshFlex Insulated Lunch Bag", category:"lunch-bag", emoji:"👜", price:349, mrp:599, rating:4.7, reviews:1890, badge:"sale", isNew:false, colors:["#1565c0","#c62828","#2e7d32"], description:"Keeps food fresh and temperature stable for up to 6 hours. Spacious main compartment with leak-proof lining.", features:["6Hr Insulation","Leak-proof Lining","Easy Clean","Shoulder Strap","3 Compartments"] },
  { id:8, name:"Cool Panda Tiffin Carrier", category:"lunch-bag", emoji:"🐼", price:279, mrp:449, rating:4.8, reviews:3200, badge:"hot", isNew:false, colors:["#000","#4caf50","#e91e63"], description:"Adorable panda themed lunch bag for primary kids. Waterproof base, easy clean interior. Kids go crazy for it!", features:["Waterproof Base","Easy Wipe","Shoulder Strap","Card Pocket","Insulated"] },
  { id:9, name:"Arctic Freeze Lunch Tote", category:"lunch-bag", emoji:"❄️", price:449, mrp:699, rating:4.6, reviews:945, badge:"new", isNew:true, colors:["#0288d1","#37474f","#880e4f"], description:"Premium arctic insulation keeps food cold up to 8 hours. Professional look for big kids and adults.", features:["8Hr Cooling","Premium Zippers","Multiple Pockets","Detachable Strap","Ice Pack Pocket"] },
  { id:10, name:"Superhero Squad Lunch Bag", category:"lunch-bag", emoji:"🦸", price:299, mrp:499, rating:4.9, reviews:2780, badge:"best", isNew:false, colors:["#1565c0","#c62828","#f57f17"], description:"Super hero themed lunch bag with vibrant print. Your little hero will love carrying this to school!", features:["Insulated","Leak Proof","Easy Clean","Velcro Closure","Side Mesh Pockets"] },
  { id:11, name:"HydroMax Pro 750ml", category:"water-bottle", emoji:"🥤", price:599, mrp:999, rating:4.8, reviews:4120, badge:"sale", isNew:false, colors:["#1565c0","#c62828","#2e7d32","#37474f"], description:"Double-wall vacuum insulated stainless steel bottle. Keeps drinks cold 24hrs or hot 12hrs. BPA-free and eco-friendly!", features:["750ml Capacity","24Hr Cold / 12Hr Hot","BPA-Free","Leak-Proof Lid","Wide Mouth"] },
  { id:12, name:"SipSip Sipper with Straw", category:"water-bottle", emoji:"🧋", price:299, mrp:449, rating:4.9, reviews:5670, badge:"hot", isNew:false, colors:["#e91e63","#9c27b0","#00bcd4","#ff9800"], description:"Fun flip-top sipper bottle with built-in straw. Perfect for kids who love to sip. Super easy to open and close.", features:["500ml","Flip-Top Lid","Built-in Straw","Non-Slip Grip","Easy to Open"] },
  { id:13, name:"Milton Thermosteel 1L", category:"water-bottle", emoji:"🍶", price:799, mrp:1199, rating:4.7, reviews:2340, badge:null, isNew:false, colors:["#37474f","#880e4f","#1b5e20"], description:"Iconic Milton thermosteel with classic design. Trusted by millions of Indian families for over 40 years!", features:["1L Capacity","18 Hours Hot","24 Hours Cold","Food Grade Steel","Easy Pour Lid"] },
  { id:14, name:"Neon Glow Sports Bottle", category:"water-bottle", emoji:"💧", price:399, mrp:649, rating:4.5, reviews:1230, badge:"new", isNew:true, colors:["#00e676","#ff1744","#2979ff","#ffc400"], description:"Bright neon sports bottle with leak-proof push-button lid. Perfect for active kids and athletes.", features:["600ml","One-Touch Lid","Wrist Loop","BPA-Free Tritan","Dishwasher Safe"] },
  { id:15, name:"Dino Spout Bottle for Kids", category:"water-bottle", emoji:"🦖", price:249, mrp:399, rating:4.8, reviews:3450, badge:"best", isNew:false, colors:["#388e3c","#f57f17","#1976d2","#880e4f"], description:"Adorable dinosaur spout bottle designed for little hands. Easy to grip, impossible to spill!", features:["350ml","Soft Spout","Anti-Spill","Ergonomic Handle","Cute Dino Design"] },
  { id:16, name:"Cello FreshSeal 3-Tier", category:"lunch-box", emoji:"🍱", price:449, mrp:699, rating:4.6, reviews:2891, badge:"sale", isNew:false, colors:["#1565c0","#c62828","#2e7d32"], description:"Classic 3-tier tiffin box with airtight seal. Keeps food fresh, hot and delicious till lunch time!", features:["3 Containers","Airtight Seal","Microwave Safe","Dishwasher Safe","Leak-Proof"] },
  { id:17, name:"BentoMax Kids Lunch Box", category:"lunch-box", emoji:"🥙", price:549, mrp:849, rating:4.8, reviews:3210, badge:"hot", isNew:false, colors:["#e91e63","#9c27b0","#00bcd4","#ff9800"], description:"Fun bento-style divided lunch box. Separate compartments keep food items from mixing. Kids go crazy for it!", features:["5 Compartments","BPA Free","Dishwasher Safe","Portion Control","Colourful Design"] },
  { id:18, name:"InsuloCook Thermal Box", category:"lunch-box", emoji:"♨️", price:799, mrp:1299, rating:4.7, reviews:1450, badge:"new", isNew:true, colors:["#37474f","#880e4f","#1b5e20"], description:"Thermal insulated food container that keeps food hot for 4 hours. Perfect for kids who want hot lunch!", features:["4Hr Heat Retention","Stainless Inner","Leak-Proof Lid","Wide Mouth","Self-Sealing"] },
  { id:19, name:"Tupperware Lunch Set", category:"lunch-box", emoji:"📦", price:649, mrp:899, rating:4.9, reviews:5120, badge:"best", isNew:false, colors:["#1565c0","#c62828"], description:"The trusted Tupperware lunch set! Lifetime seal guarantee, microwave and dishwasher safe. Lasts for years!", features:["2 Containers","Lifetime Guarantee","Microwave Safe","200ml+400ml","Leak-Proof"] },
  { id:20, name:"Animal Friends Lunch Box", category:"lunch-box", emoji:"🐻", price:349, mrp:549, rating:4.7, reviews:2670, badge:"sale", isNew:false, colors:["#388e3c","#f57f17","#1976d2","#880e4f"], description:"Adorable animal-themed lunch box that makes kids excited for lunch time. Snap-lock lid, easy for kids to open.", features:["2 Layer","Snap Lock","BPA Free","Animal Design","Easy Open for Kids"] },
  { id:21, name:"Classmate Pro Notebook Set (6)", category:"stationery", emoji:"📓", price:299, mrp:449, rating:4.7, reviews:8900, badge:"sale", isNew:false, colors:["#1565c0","#c62828","#2e7d32","#f57f17","#9c27b0","#37474f"], description:"Premium quality ruled notebooks with bright covers. Perfect for school use, with 120 pages per book.", features:["120 Pages Each","Ruled Lines","140GSM Cover","Set of 6","Siflon Paper"] },
  { id:22, name:"DOMS Pencil Deluxe Kit", category:"stationery", emoji:"✏️", price:149, mrp:249, rating:4.8, reviews:12340, badge:"hot", isNew:false, colors:["#f57f17","#388e3c","#1565c0"], description:"DOMS premium drawing pencil set with HB, 2B, 4B, 6B grades. Perfect for writing and sketching.", features:["20 Pencils","HB to 6B","Pre-Sharpened","Break-Resistant","Smooth Writing"] },
  { id:23, name:"Maped Color'Peps Crayons 36", category:"stationery", emoji:"🖍️", price:199, mrp:329, rating:4.9, reviews:6780, badge:"best", isNew:false, colors:["#e91e63","#ff9800","#9c27b0","#00bcd4"], description:"Bright, vivid 36-colour crayon set with chunky grip. Non-toxic and washable – perfect for young artists!", features:["36 Colours","Non-Toxic","Washable","Break-Resistant","Easy-Grip"] },
  { id:24, name:"Staedtler Geometry Box", category:"stationery", emoji:"📐", price:279, mrp:449, rating:4.8, reviews:4320, badge:"new", isNew:true, colors:["#1565c0","#880e4f","#2e7d32"], description:"Professional Staedtler geometry box with compass, set squares, protractor and divider. Mathematics made easy!", features:["Full Compass","2 Set Squares","Protractor","Divider","Metal Case"] },
  { id:25, name:"Rainbow Art Colour Set", category:"stationery", emoji:"🎨", price:399, mrp:649, rating:4.7, reviews:3210, badge:"sale", isNew:false, colors:["#e91e63","#9c27b0","#00bcd4","#ff9800"], description:"Complete art set with watercolours, sketch pens, crayons and a brush. Everything a budding artist needs!", features:["48 Sketch Pens","24 Watercolors","12 Crayons","3 Brushes","Carry Case"] },
  { id:26, name:"Smart Pencil Box with Lock", category:"stationery", emoji:"🖊️", price:249, mrp:399, rating:4.6, reviews:2980, badge:null, isNew:false, colors:["#1565c0","#c62828","#2e7d32","#37474f"], description:"Magnetic snap pencil box with double-layer tray. Fits pencils, pens, erasers, sharpeners and more!", features:["Double Layer","Magnetic Lock","Anti-Scratch","15cm Ruler","Large Capacity"] },
  { id:27, name:"Magnetic Bookmarks Set", category:"accessories", emoji:"🔖", price:99, mrp:179, rating:4.7, reviews:5670, badge:"sale", isNew:false, colors:["#e91e63","#9c27b0","#00bcd4","#ff9800","#388e3c"], description:"Adorable magnetic bookmarks that clip onto pages. Never lose your page again! Pack of 12 cute designs.", features:["12 Pieces","Magnetic","Reusable","Multiple Designs","Ideal Gift"] },
  { id:28, name:"School ID Card Holder", category:"accessories", emoji:"🪪", price:79, mrp:149, rating:4.5, reviews:3210, badge:null, isNew:false, colors:["#1565c0","#c62828","#2e7d32","#37474f"], description:"Clear ID card holder with breakaway safety lanyard. Holds ID card, access card and small notes.", features:["Breakaway Lanyard","Clear Pouch","Safety Clip","80cm Length","Adjustable"] },
  { id:29, name:"Portable Mini Stapler Set", category:"accessories", emoji:"📌", price:129, mrp:229, rating:4.6, reviews:1890, badge:"new", isNew:true, colors:["#37474f","#c62828","#1565c0"], description:"Compact stapler with 100 staples included. Fits in any pencil box, perfect for school and office use!", features:["Mini Size","100 Staples","No-Jam Design","Easy Load","Metal Body"] },
  { id:30, name:"Scientific Calculator", category:"accessories", emoji:"🔢", price:499, mrp:799, rating:4.8, reviews:7890, badge:"best", isNew:false, colors:["#37474f","#1565c0","#c62828"], description:"Advanced scientific calculator with 240+ functions. Approved for board exams. Solar + battery powered.", features:["240 Functions","Solar+Battery","Exam Approved","Large Display","Durable Keys"] },
];

// ─── APP STATE ─────────────────────────────────────────────────────────────────
let currentUser = null;
let userProfile = null;
let cart = [];
let wishlist = [];
let addresses = [];
let selectedAddressIdx = 0;
let selectedPayMethod = 'razorpay';
let appliedCoupon = null;
let checkoutCurrentStep = 1;
let selectedAddrType = 'Home';
let currentFilter = 'all';
let currentSort = 'default';
let currentView = 'grid';
let displayCount = 12;
let modalQty = 1;
let slideIndex = 0;
let slideTimer;

const COUPONS = {
  'SCHOOL10': { type: 'percent', value: 10, label: '10% OFF' },
  'FLAT50': { type: 'flat', value: 50, label: '₹50 OFF' },
  'FIRST20': { type: 'percent', value: 20, label: '20% OFF (First Order)' },
};

// ─── LOCAL STORAGE FALLBACKS ──────────────────────────────────────────────────
function loadLocal() {
  cart = JSON.parse(localStorage.getItem('sm_cart') || '[]');
  wishlist = JSON.parse(localStorage.getItem('sm_wishlist') || '[]');
  addresses = JSON.parse(localStorage.getItem('sm_addresses') || '[]');
}
function saveCartLocal() { localStorage.setItem('sm_cart', JSON.stringify(cart)); }
function saveWishlistLocal() { localStorage.setItem('sm_wishlist', JSON.stringify(wishlist)); }
function saveAddressLocal() { localStorage.setItem('sm_addresses', JSON.stringify(addresses)); }

// ─── FIREBASE USER SYNC ───────────────────────────────────────────────────────
async function syncUserData(uid) {
  if (!firebaseReady) return;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      userProfile = snap.data();
      cart = userProfile.cart || cart;
      wishlist = userProfile.wishlist || wishlist;
      addresses = userProfile.addresses || addresses;
    }
  } catch(e) { console.warn('Sync failed:', e); }
}

async function saveUserData() {
  if (!firebaseReady || !currentUser) { saveCartLocal(); saveWishlistLocal(); return; }
  try {
    await setDoc(doc(db, 'users', currentUser.uid), {
      cart, wishlist, addresses,
      email: currentUser.email,
      displayName: currentUser.displayName || '',
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch(e) { saveCartLocal(); saveWishlistLocal(); }
}

// ─── AUTH STATE LISTENER ──────────────────────────────────────────────────────
if (firebaseReady) {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
      await syncUserData(user.uid);
      onUserLoggedIn(user);
    } else {
      onUserLoggedOut();
    }
    updateCartUI();
    updateWishlistUI();
  });
} else {
  loadLocal();
}

function onUserLoggedIn(user) {
  const name = user.displayName || user.email.split('@')[0];
  document.getElementById('accountLabel').textContent = name.split(' ')[0];
  document.getElementById('ordersNavBtn').style.display = '';
  renderAccountDropdown(true, user);
  closeAuthModal();
  showToast(`👋 Welcome back, ${name.split(' ')[0]}!`, 'success');
}

function onUserLoggedOut() {
  loadLocal();
  document.getElementById('accountLabel').textContent = 'Account';
  document.getElementById('ordersNavBtn').style.display = 'none';
  renderAccountDropdown(false, null);
}

function renderAccountDropdown(isLoggedIn, user) {
  const el = document.getElementById('accountDropdownContent');
  if (!isLoggedIn) {
    el.innerHTML = `
      <div style="padding:16px;text-align:center">
        <div style="font-size:2.5rem;margin-bottom:8px">👋</div>
        <div style="font-weight:700;font-size:0.95rem;margin-bottom:4px;color:#1a237e">Hello, Guest!</div>
        <div style="font-size:0.82rem;color:#6b7280;margin-bottom:14px">Login to see your orders & wishlist</div>
        <button onclick="openAuthModal()" style="width:100%;padding:10px;background:#1a237e;color:#fff;border-radius:10px;font-weight:700;font-family:Nunito,sans-serif;cursor:pointer">Login / Sign Up</button>
      </div>`;
  } else {
    const name = user.displayName || user.email;
    el.innerHTML = `
      <div class="dropdown-user-info">
        <strong>${name}</strong>
        <span>${user.email}</span>
      </div>
      <div class="dropdown-item" onclick="openProfileModal()"><i class="fa fa-user-circle"></i> My Profile</div>
      <div class="dropdown-item" onclick="openOrdersModal()"><i class="fa fa-box"></i> My Orders</div>
      <div class="dropdown-item" onclick="openAddressManager()"><i class="fa fa-location-dot"></i> Manage Addresses</div>
      <div class="dropdown-item danger" onclick="logoutUser()"><i class="fa fa-sign-out-alt"></i> Logout</div>`;
  }
}

// ─── AUTH FUNCTIONS ───────────────────────────────────────────────────────────
window.openAuthModal = function() {
  document.getElementById('authOverlay').classList.add('active');
  document.getElementById('authModal').classList.add('active');
  document.body.style.overflow = 'hidden';
  closeAccountDropdown();
};

function closeAuthModal() {
  document.getElementById('authOverlay').classList.remove('active');
  document.getElementById('authModal').classList.remove('active');
  document.body.style.overflow = '';
}

window.switchAuthTab = function(tab) {
  document.getElementById('loginPanel').style.display = tab === 'login' ? '' : 'none';
  document.getElementById('signupPanel').style.display = tab === 'signup' ? '' : 'none';
};

window.togglePw = function(inputId, btn) {
  const inp = document.getElementById(inputId);
  const isHidden = inp.type === 'password';
  inp.type = isHidden ? 'text' : 'password';
  btn.innerHTML = `<i class="fa fa-eye${isHidden ? '-slash' : ''}"></i>`;
};

window.loginWithEmail = async function() {
  if (!firebaseReady) { showDemoMode(); return; }
  const email = document.getElementById('loginEmail').value.trim();
  const pw = document.getElementById('loginPw').value;
  if (!email || !pw) { showToast('⚠️ Please fill all fields', 'error'); return; }
  try {
    setAuthLoading(true);
    await signInWithEmailAndPassword(auth, email, pw);
  } catch(e) {
    showToast('❌ ' + getAuthError(e.code), 'error');
  } finally { setAuthLoading(false); }
};

window.signupWithEmail = async function() {
  if (!firebaseReady) { showDemoMode(); return; }
  const first = document.getElementById('signupFirst').value.trim();
  const last = document.getElementById('signupLast').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const phone = document.getElementById('signupPhone').value.trim();
  const pw = document.getElementById('signupPw').value;
  const pw2 = document.getElementById('signupPwConfirm').value;
  const agreed = document.getElementById('agreeTerms').checked;

  if (!first || !email || !pw) { showToast('⚠️ Please fill required fields', 'error'); return; }
  if (pw !== pw2) { showToast('⚠️ Passwords do not match', 'error'); return; }
  if (pw.length < 6) { showToast('⚠️ Password must be at least 6 characters', 'error'); return; }
  if (!agreed) { showToast('⚠️ Please accept the terms', 'error'); return; }

  try {
    setAuthLoading(true);
    const cred = await createUserWithEmailAndPassword(auth, email, pw);
    await updateProfile(cred.user, { displayName: `${first} ${last}`.trim() });
    await setDoc(doc(db, 'users', cred.user.uid), {
      displayName: `${first} ${last}`.trim(),
      email, phone, cart: [], wishlist: [], addresses: [],
      createdAt: serverTimestamp()
    });
    showToast('🎉 Account created! Welcome to SchoolMart!', 'success');
  } catch(e) {
    showToast('❌ ' + getAuthError(e.code), 'error');
  } finally { setAuthLoading(false); }
};

window.loginWithGoogle = async function() {
  if (!firebaseReady) { showDemoMode(); return; }
  try {
    setAuthLoading(true);
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        displayName: user.displayName, email: user.email,
        cart: [], wishlist: [], addresses: [], createdAt: serverTimestamp()
      });
    }
  } catch(e) {
    showToast('❌ Google login failed. Try again.', 'error');
  } finally { setAuthLoading(false); }
};

window.forgotPassword = async function() {
  if (!firebaseReady) { showDemoMode(); return; }
  const email = document.getElementById('loginEmail').value.trim();
  if (!email) { showToast('⚠️ Enter your email above first', 'error'); return; }
  try {
    await sendPasswordResetEmail(auth, email);
    showToast('📧 Password reset email sent! Check your inbox.', 'success');
  } catch(e) {
    showToast('❌ ' + getAuthError(e.code), 'error');
  }
};

window.logoutUser = async function() {
  if (!firebaseReady) { currentUser = null; onUserLoggedOut(); return; }
  try {
    await signOut(auth);
    loadLocal();
    updateCartUI();
    updateWishlistUI();
    showToast('👋 Logged out successfully', '');
  } catch(e) { console.error(e); }
};

function setAuthLoading(on) {
  const btn = document.querySelector('.auth-modal .auth-submit');
  if (btn) { btn.disabled = on; btn.innerHTML = on ? '<div class="spinner"></div> Please wait...' : btn.dataset.orig || 'Submit'; }
}

function getAuthError(code) {
  const map = {
    'auth/email-already-in-use': 'Email already registered. Try logging in.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/invalid-email': 'Invalid email address.',
    'auth/too-many-requests': 'Too many attempts. Try again later.',
    'auth/weak-password': 'Password is too weak.',
    'auth/popup-closed-by-user': 'Login popup was closed.',
  };
  return map[code] || 'Something went wrong. Try again.';
}

function showDemoMode() {
  showToast('⚙️ Setup Firebase to enable accounts! See app.js for instructions.', '');
  // Simulate demo login for testing
  currentUser = { uid: 'demo', email: 'demo@schoolmart.in', displayName: 'Demo User' };
  onUserLoggedIn(currentUser);
}

// ─── ACCOUNT DROPDOWN TOGGLE ──────────────────────────────────────────────────
function closeAccountDropdown() {
  document.getElementById('accountDropdown').classList.remove('open');
}

// ─── CART ─────────────────────────────────────────────────────────────────────
window.addToCart = function(e, id, qty = 1) {
  e && e.stopPropagation();
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty += qty;
  else cart.push({ ...prod, qty });
  saveUserData();
  updateCartUI();
  showToast(`🛒 ${prod.name} added to cart!`, 'success');
};

window.buyNow = function(e, id) {
  e && e.stopPropagation();
  addToCart(e, id);
  closeModal();
  setTimeout(() => openCart(), 200);
};

function updateCartUI() {
  const total = cart.reduce((s, c) => s + c.qty, 0);
  document.getElementById('cartCount').textContent = total;
  const itemsEl = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  if (!cart.length) {
    itemsEl.innerHTML = `<div class="cart-empty"><i class="fa fa-cart-shopping"></i><p>Your cart is empty!</p><span>Add some awesome products</span></div>`;
    footerEl.style.display = 'none'; return;
  }
  itemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-emoji">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₹${(item.price * item.qty).toLocaleString()}</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="changeQty(${item.id},-1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id},1)">+</button>
        </div>
      </div>
      <button class="remove-item" onclick="removeFromCart(${item.id})"><i class="fa fa-trash"></i></button>
    </div>
  `).join('');
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const savedAmt = cart.reduce((s, c) => s + (c.mrp - c.price) * c.qty, 0);
  document.getElementById('cartTotal').textContent = `₹${subtotal.toLocaleString()}`;
  document.getElementById('cartSavings').textContent = savedAmt > 0 ? `🎉 You save ₹${savedAmt.toLocaleString()} on this order!` : '';
  footerEl.style.display = 'block';
}

window.changeQty = function(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) { cart = cart.filter(c => c.id !== id); showToast('🗑 Item removed', 'error'); }
  saveUserData();
  updateCartUI();
};

window.removeFromCart = function(id) {
  cart = cart.filter(c => c.id !== id);
  saveUserData();
  updateCartUI();
  showToast('🗑 Item removed', 'error');
};

// ─── CHECKOUT ─────────────────────────────────────────────────────────────────
window.startCheckout = function() {
  if (!cart.length) { showToast('🛒 Cart is empty!', 'error'); return; }
  if (!currentUser) {
    closeCart();
    showToast('🔐 Please login to checkout', '');
    setTimeout(() => openAuthModal(), 300);
    return;
  }
  closeCart();
  checkoutCurrentStep = 1;
  appliedCoupon = null;
  openCheckoutModal();
};

function openCheckoutModal() {
  renderCheckoutStep(1);
  document.getElementById('checkoutOverlay').classList.add('active');
  document.getElementById('checkoutModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCheckoutModal() {
  document.getElementById('checkoutOverlay').classList.remove('active');
  document.getElementById('checkoutModal').classList.remove('active');
  document.body.style.overflow = '';
}

window.goCheckoutStep = function(step) {
  if (step === 2 && !validateStep1()) return;
  checkoutCurrentStep = step;
  renderCheckoutStep(step);
};

function renderCheckoutStep(step) {
  ['checkoutStep1','checkoutStep2','checkoutStep3'].forEach((id, i) => {
    document.getElementById(id).style.display = (i + 1 === step) ? '' : 'none';
  });
  ['step1Ind','step2Ind','step3Ind'].forEach((id, i) => {
    const el = document.getElementById(id);
    el.className = 'step' + (i + 1 < step ? ' done' : i + 1 === step ? ' active' : '');
    if (i + 1 < step) el.querySelector('span').innerHTML = '✓';
    else el.querySelector('span').innerHTML = i + 1;
  });

  if (step === 1) renderAddressStep();
  if (step === 2) renderOrderReview();
  if (step === 3) renderPaymentStep();
}

function renderAddressStep() {
  const container = document.getElementById('savedAddresses');
  const formEl = document.getElementById('addAddressForm');
  if (addresses.length === 0) {
    container.innerHTML = '';
    formEl.style.display = '';
    return;
  }
  container.innerHTML = addresses.map((a, i) => `
    <div class="saved-address-card ${i === selectedAddressIdx ? 'selected' : ''}" onclick="selectAddr(${i})">
      ${i === selectedAddressIdx ? '<div class="addr-selected-badge"><i class="fa fa-check"></i></div>' : ''}
      <div class="addr-type-tag"><i class="fa fa-${a.type==='Home'?'home':a.type==='Work'?'briefcase':'map-pin'}"></i> ${a.type}</div>
      <div class="addr-name">${a.name}</div>
      <div class="addr-detail">${a.line1}${a.line2 ? ', '+a.line2 : ''}, ${a.city}, ${a.state} – ${a.pin}</div>
      <div class="addr-phone"><i class="fa fa-phone"></i> ${a.phone}</div>
    </div>
  `).join('');
  container.innerHTML += `<button class="add-new-addr-btn" onclick="toggleAddressForm()"><i class="fa fa-plus"></i> Add New Address</button>`;
  formEl.style.display = 'none';

  // Continue button
  if (!container.querySelector('.auth-submit')) {
    const btn = document.createElement('button');
    btn.className = 'auth-submit';
    btn.style.marginTop = '16px';
    btn.innerHTML = 'Deliver Here <i class="fa fa-arrow-right"></i>';
    btn.onclick = () => goCheckoutStep(2);
    container.appendChild(btn);
  }
}

window.toggleAddressForm = function() {
  document.getElementById('addAddressForm').style.display = '';
};

window.selectAddr = function(i) {
  selectedAddressIdx = i;
  renderAddressStep();
};

window.saveAddress = async function() {
  const name = document.getElementById('addrName').value.trim();
  const phone = document.getElementById('addrPhone').value.trim();
  const line1 = document.getElementById('addrLine1').value.trim();
  const line2 = document.getElementById('addrLine2').value.trim();
  const city = document.getElementById('addrCity').value.trim();
  const state = document.getElementById('addrState').value;
  const pin = document.getElementById('addrPin').value.trim();
  if (!name || !phone || !line1 || !city || !state || !pin) { showToast('⚠️ Fill all required fields', 'error'); return; }
  if (!/^\d{10}$/.test(phone.replace(/\s/g,''))) { showToast('⚠️ Enter a valid 10-digit phone', 'error'); return; }
  if (!/^\d{6}$/.test(pin)) { showToast('⚠️ Enter a valid 6-digit PIN', 'error'); return; }

  const addr = { name, phone, line1, line2, city, state, pin, type: selectedAddrType };
  addresses.push(addr);
  selectedAddressIdx = addresses.length - 1;
  saveAddressLocal();
  if (firebaseReady && currentUser) {
    try { await updateDoc(doc(db,'users',currentUser.uid), { addresses }); } catch(e){}
  }
  showToast('📍 Address saved!', 'success');
  goCheckoutStep(2);
};

function validateStep1() {
  if (addresses.length === 0) { showToast('⚠️ Please add a delivery address', 'error'); return false; }
  return true;
}

function getOrderTotal() {
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const shipping = subtotal >= 499 ? 0 : 49;
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'percent') discount = Math.round(subtotal * appliedCoupon.value / 100);
    else discount = appliedCoupon.value;
  }
  return { subtotal, shipping, discount, total: subtotal + shipping - discount };
}

function renderOrderReview() {
  const items = document.getElementById('orderReviewItems');
  items.innerHTML = cart.map(item => `
    <div class="order-review-item">
      <div class="item-emoji">${item.emoji}</div>
      <div class="item-info">
        <div class="item-name">${item.name}</div>
        <div class="item-qty">Qty: ${item.qty}</div>
      </div>
      <div class="item-price">₹${(item.price * item.qty).toLocaleString()}</div>
    </div>
  `).join('');

  renderPriceBreakdown();

  const addr = addresses[selectedAddressIdx];
  document.getElementById('selectedAddrPreview').innerHTML =
    `<strong>📍 Delivering to:</strong>${addr.name} · ${addr.line1}, ${addr.city} – ${addr.pin} · ${addr.phone}`;
}

function renderPriceBreakdown() {
  const { subtotal, shipping, discount, total } = getOrderTotal();
  document.getElementById('orderPriceBreakdown').innerHTML = `
    <div class="price-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString()}</span></div>
    <div class="price-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:#00897b">FREE</span>' : '₹'+shipping}</span></div>
    ${discount > 0 ? `<div class="price-row savings"><span>Coupon (${appliedCoupon.label})</span><span>−₹${discount}</span></div>` : ''}
    <div class="price-row total"><span>Total</span><span>₹${total.toLocaleString()}</span></div>
  `;
}

window.applyCoupon = function() {
  const code = document.getElementById('couponInput').value.trim().toUpperCase();
  if (COUPONS[code]) {
    appliedCoupon = COUPONS[code];
    showToast(`🎟 Coupon ${code} applied: ${appliedCoupon.label}`, 'success');
    renderPriceBreakdown();
  } else {
    appliedCoupon = null;
    showToast('❌ Invalid coupon code', 'error');
  }
};

function renderPaymentStep() {
  const { total } = getOrderTotal();
  document.getElementById('finalAmountBox').innerHTML = `
    <div><div class="label">Total Amount</div><div style="font-size:0.8rem;opacity:0.7">${cart.length} item(s)</div></div>
    <div class="amount">₹${total.toLocaleString()}</div>
  `;
  document.getElementById('payNowBtn').innerHTML =
    selectedPayMethod === 'cod'
      ? '<i class="fa fa-box"></i> Confirm COD Order'
      : `<i class="fa fa-lock"></i> Pay ₹${total.toLocaleString()} Securely`;
}

window.selectPayMethod = function(el) {
  document.querySelectorAll('.pay-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  selectedPayMethod = el.dataset.method;
  renderPaymentStep();
};

// ─── PAYMENT (RAZORPAY) ───────────────────────────────────────────────────────
window.initiatePayment = async function() {
  const { total } = getOrderTotal();
  if (selectedPayMethod === 'cod') {
    await placeOrder('COD', 'cod_' + Date.now());
    return;
  }

  // Check if Razorpay script is loaded
  if (typeof Razorpay === 'undefined') {
    // Load Razorpay script dynamically
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => openRazorpay(total);
    script.onerror = () => showToast('❌ Payment gateway unavailable. Setup Razorpay key.', 'error');
    document.head.appendChild(script);
    return;
  }
  openRazorpay(total);
};

function openRazorpay(total) {
  const addr = addresses[selectedAddressIdx];
  const userName = currentUser?.displayName || addr.name;
  const userEmail = currentUser?.email || 'guest@schoolmart.in';

  if (RAZORPAY_KEY.includes('REPLACE')) {
    // Demo mode – simulate payment success
    showToast('💡 Demo: Configure Razorpay key for real payments!', '');
    setTimeout(() => placeOrder('DEMO', 'demo_pay_' + Date.now()), 1000);
    return;
  }

  const options = {
    key: RAZORPAY_KEY,
    amount: total * 100, // Razorpay accepts amount in paise
    currency: 'INR',
    name: 'SchoolMart',
    description: `Order of ${cart.length} item(s)`,
    image: '', // Add your logo URL here
    prefill: { name: userName, email: userEmail, contact: addr.phone },
    notes: { address: `${addr.line1}, ${addr.city}` },
    theme: { color: '#1a237e' },
    handler: async function(response) {
      await placeOrder('PAID', response.razorpay_payment_id);
    },
    modal: {
      ondismiss: function() { showToast('⚠️ Payment cancelled', 'error'); }
    }
  };

  try {
    const rzp = new Razorpay(options);
    rzp.on('payment.failed', (resp) => showToast('❌ Payment failed: ' + resp.error.description, 'error'));
    rzp.open();
  } catch(e) {
    showToast('❌ Payment setup error. Check Razorpay key.', 'error');
  }
}

async function placeOrder(payStatus, paymentId) {
  const { subtotal, shipping, discount, total } = getOrderTotal();
  const addr = addresses[selectedAddressIdx];
  const orderId = 'SM' + Date.now().toString().slice(-8);

  const orderData = {
    orderId,
    items: cart.map(i => ({ id: i.id, name: i.name, emoji: i.emoji, price: i.price, qty: i.qty })),
    address: addr,
    subtotal, shipping, discount, total,
    payStatus, paymentId,
    status: payStatus === 'COD' ? 'Confirmed (COD)' : payStatus === 'DEMO' ? 'Processing' : 'Processing',
    createdAt: new Date().toISOString(),
    uid: currentUser?.uid || 'guest'
  };

  // Save to Firestore
  if (firebaseReady && currentUser) {
    try {
      await addDoc(collection(db, 'orders'), orderData);
    } catch(e) { console.warn('Order save failed', e); }
  }

  // Save to localStorage as fallback
  const orders = JSON.parse(localStorage.getItem('sm_orders') || '[]');
  orders.unshift(orderData);
  localStorage.setItem('sm_orders', JSON.stringify(orders));

  // Clear cart
  cart = [];
  saveUserData();
  updateCartUI();
  appliedCoupon = null;

  // Close checkout, show success
  closeCheckoutModal();
  showOrderSuccess(orderId, payStatus, total);
}

function showOrderSuccess(orderId, payStatus, total) {
  document.getElementById('successOverlay').classList.add('active');
  document.getElementById('successModal').classList.add('active');
  document.getElementById('successMsg').textContent =
    payStatus === 'COD'
      ? `Pay ₹${total.toLocaleString()} when your order arrives. Estimated delivery: 3-5 days.`
      : `₹${total.toLocaleString()} paid successfully. Estimated delivery: 2-4 days.`;
  document.getElementById('orderIdBox').innerHTML = `<i class="fa fa-box"></i> Order ID: ${orderId}`;
  document.body.style.overflow = 'hidden';
}

window.closeSuccessModal = function() {
  document.getElementById('successOverlay').classList.remove('active');
  document.getElementById('successModal').classList.remove('active');
  document.body.style.overflow = '';
};

// ─── ORDERS MODAL ─────────────────────────────────────────────────────────────
window.openOrdersModal = function() {
  if (!currentUser) { openAuthModal(); return; }
  closeSuccessModal();
  closeAccountDropdown();
  loadOrdersList();
  document.getElementById('ordersOverlay').classList.add('active');
  document.getElementById('ordersModal').classList.add('active');
  document.body.style.overflow = 'hidden';
};

async function loadOrdersList() {
  const list = document.getElementById('ordersList');
  list.innerHTML = '<div class="auth-loading"><div class="spinner"></div> Loading orders...</div>';

  let orders = [];

  // Try Firestore first
  if (firebaseReady && currentUser) {
    try {
      const q = query(collection(db,'orders'), where('uid','==',currentUser.uid), orderBy('createdAt','desc'));
      const snap = await getDocs(q);
      snap.forEach(d => orders.push(d.data()));
    } catch(e) { /* fallback */ }
  }

  // Fallback: localStorage
  if (!orders.length) {
    orders = JSON.parse(localStorage.getItem('sm_orders') || '[]');
  }

  if (!orders.length) {
    list.innerHTML = `
      <div class="orders-empty">
        <i class="fa fa-box-open"></i>
        <h3>No orders yet!</h3>
        <p>Start shopping and your orders will appear here.</p>
        <button onclick="closeOrdersModal();filterProducts('all')">Shop Now</button>
      </div>`;
    return;
  }

  list.innerHTML = orders.map(o => {
    const statusClass = {
      'Processing': 'status-processing', 'Confirmed (COD)': 'status-cod',
      'Shipped': 'status-shipped', 'Delivered': 'status-delivered', 'DEMO': 'status-processing'
    }[o.status] || 'status-placed';

    const trackingSteps = [
      { label: 'Placed', done: true },
      { label: 'Processing', done: ['Shipped','Delivered'].includes(o.status) },
      { label: 'Shipped', done: o.status === 'Delivered' },
      { label: 'Delivered', done: o.status === 'Delivered' },
    ];

    return `
      <div class="order-card">
        <div class="order-card-header">
          <div>
            <div class="order-id">Order #${o.orderId}</div>
            <div class="order-date">${new Date(o.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
          </div>
          <span class="order-status ${statusClass}">${o.status}</span>
        </div>
        <div class="order-card-items">
          ${o.items.map(it => `
            <div class="order-item-row">
              <span class="oi-emoji">${it.emoji}</span>
              <span class="oi-name">${it.name}</span>
              <span class="oi-qty">×${it.qty}</span>
              <span class="oi-price">₹${(it.price * it.qty).toLocaleString()}</span>
            </div>`).join('')}
        </div>
        <div class="order-tracking">
          <div class="tracking-steps">
            ${trackingSteps.map((t,i) => `
              <div class="tracking-step ${t.done ? 'done' : i === trackingSteps.findIndex(s=>!s.done) ? 'active' : ''}">
                <div class="track-dot">${t.done ? '✓' : i+1}</div>
                <div class="track-label">${t.label}</div>
              </div>`).join('')}
          </div>
        </div>
        <div class="order-card-footer">
          <div class="order-addr-preview">📍 ${o.address?.city || ''}, ${o.address?.state || ''}</div>
          <div class="order-total-amt">₹${o.total?.toLocaleString()}</div>
        </div>
      </div>
    `;
  }).join('');
}

function closeOrdersModal() {
  document.getElementById('ordersOverlay').classList.remove('active');
  document.getElementById('ordersModal').classList.remove('active');
  document.body.style.overflow = '';
}

window.closeOrdersModal = closeOrdersModal;

// ─── PROFILE MODAL ────────────────────────────────────────────────────────────
window.openProfileModal = function() {
  closeAccountDropdown();
  const el = document.getElementById('profileContent');
  const user = currentUser;
  if (!user) { openAuthModal(); return; }
  const name = user.displayName || 'User';
  const initials = name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  el.innerHTML = `
    <div class="profile-avatar-row">
      <div class="profile-avatar">${user.photoURL ? `<img src="${user.photoURL}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : initials}</div>
      <div>
        <div class="profile-avatar-name">${name}</div>
        <div class="profile-avatar-email">${user.email}</div>
      </div>
    </div>
    <div class="form-field"><label>Full Name</label><input id="profileName" value="${name}" /></div>
    <div class="form-field"><label>Email</label><input value="${user.email}" disabled style="opacity:0.6" /></div>
    <button class="auth-submit" onclick="saveProfile()"><i class="fa fa-save"></i> Save Profile</button>
    <div style="margin-top:16px;padding-top:16px;border-top:1px solid #f0f2ff">
      <button class="dropdown-item danger" style="width:100%;justify-content:center" onclick="logoutUser();closeProfileModal()">
        <i class="fa fa-sign-out-alt"></i> Logout
      </button>
    </div>
  `;
  document.getElementById('profileOverlay').classList.add('active');
  document.getElementById('profileModal').classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.saveProfile = async function() {
  const name = document.getElementById('profileName').value.trim();
  if (!name) { showToast('⚠️ Name cannot be empty', 'error'); return; }
  try {
    if (firebaseReady && currentUser) {
      await updateProfile(auth.currentUser, { displayName: name });
      await updateDoc(doc(db,'users',currentUser.uid), { displayName: name });
    }
    showToast('✅ Profile updated!', 'success');
  } catch(e) { showToast('❌ Update failed', 'error'); }
};

function closeProfileModal() {
  document.getElementById('profileOverlay').classList.remove('active');
  document.getElementById('profileModal').classList.remove('active');
  document.body.style.overflow = '';
}
window.closeProfileModal = closeProfileModal;

window.openAddressManager = function() {
  closeAccountDropdown();
  startCheckout();
};

// ─── WISHLIST ─────────────────────────────────────────────────────────────────
window.toggleWishlist = function(e, id) {
  e.stopPropagation();
  const prod = PRODUCTS.find(p => p.id === id);
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter(w => w !== id);
    showToast(`💔 Removed from wishlist`);
  } else {
    wishlist.push(id);
    showToast(`❤️ ${prod.name} wishlisted!`, 'success');
  }
  saveUserData();
  updateWishlistUI();
  renderProducts();
};

function updateWishlistUI() {
  document.getElementById('wishlistCount').textContent = wishlist.length;
  const itemsEl = document.getElementById('wishlistItems');
  if (!wishlist.length) {
    itemsEl.innerHTML = `<div class="cart-empty"><i class="fa fa-heart"></i><p>Your wishlist is empty!</p></div>`;
    return;
  }
  const prods = PRODUCTS.filter(p => wishlist.includes(p.id));
  itemsEl.innerHTML = prods.map(p => `
    <div class="cart-item">
      <div class="cart-item-emoji">${p.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${p.name}</div>
        <div class="cart-item-price">₹${p.price}</div>
        <div class="cart-item-qty" style="margin-top:8px">
          <button class="qty-btn" style="border-radius:8px;width:auto;padding:4px 12px;font-size:0.78rem" onclick="addToCart(null,${p.id})"><i class="fa fa-cart-plus"></i> Add</button>
        </div>
      </div>
      <button class="remove-item" onclick="toggleWishlist(event,${p.id})"><i class="fa fa-heart" style="color:#e53935"></i></button>
    </div>`).join('');
}

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
function getFilteredProducts() {
  let prods = [...PRODUCTS];
  if (currentFilter !== 'all') prods = prods.filter(p => p.category === currentFilter);
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  if (q) prods = prods.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  switch (currentSort) {
    case 'price-low': prods.sort((a,b) => a.price - b.price); break;
    case 'price-high': prods.sort((a,b) => b.price - a.price); break;
    case 'rating': prods.sort((a,b) => b.rating - a.rating); break;
    case 'newest': prods.sort((a,b) => (b.isNew?1:0)-(a.isNew?1:0)); break;
  }
  return prods;
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const prods = getFilteredProducts();
  const shown = prods.slice(0, displayCount);
  document.getElementById('resultsCount').textContent = `Showing ${shown.length} of ${prods.length} products`;
  document.getElementById('loadMoreBtn').style.display = prods.length > displayCount ? 'inline-flex' : 'none';
  grid.innerHTML = shown.map(p => productCard(p)).join('');
  animateCards(grid);
}

function renderDeals() {
  const dealProds = PRODUCTS.filter(p => p.badge === 'sale' || p.badge === 'hot').slice(0, 6);
  document.getElementById('dealsGrid').innerHTML = dealProds.map(p => productCard(p, true)).join('');
}

function productCard(p, isDeal = false) {
  const inWishlist = wishlist.includes(p.id);
  const discount = Math.round((1 - p.price / p.mrp) * 100);
  const badgeHTML = p.badge ? `<span class="badge-tag badge-${p.badge}">${p.badge==='sale'?discount+'% OFF':p.badge==='new'?'NEW':p.badge==='hot'?'🔥 HOT':'⭐ BEST'}</span>` : '';
  const stars = '★'.repeat(Math.floor(p.rating)) + (p.rating%1>=0.5?'½':'') + '☆'.repeat(5-Math.ceil(p.rating));
  return `
    <div class="product-card fade-up" onclick="openModal(${p.id})">
      <div class="card-badges">${badgeHTML}${p.isNew?'<span class="badge-tag badge-new">NEW</span>':''}</div>
      <button class="card-wishlist ${inWishlist?'active':''}" onclick="toggleWishlist(event,${p.id})">
        <i class="fa${inWishlist?'s':'r'} fa-heart"></i>
      </button>
      <div class="card-image-wrap">${p.emoji}</div>
      <div class="card-body">
        <div class="card-category">${p.category.replace(/-/g,' ')}</div>
        <div class="card-name">${p.name}</div>
        <div class="card-rating">
          <span class="stars">${stars}</span>
          <span class="rating-count">(${p.reviews.toLocaleString()})</span>
        </div>
        <div class="card-price-row">
          <span class="card-price">₹${p.price}</span>
          <span class="card-mrp">₹${p.mrp}</span>
          <span class="card-discount">${discount}% off</span>
        </div>
      </div>
      <div class="card-footer">
        <button class="add-to-cart" onclick="addToCart(event,${p.id})"><i class="fa fa-cart-plus"></i> Add to Cart</button>
        <button class="buy-now" onclick="buyNow(event,${p.id})">Buy</button>
      </div>
    </div>`;
}

function animateCards(container) {
  container.querySelectorAll('.product-card').forEach((c, i) => {
    c.style.opacity = '0'; c.style.transform = 'translateY(24px)';
    setTimeout(() => { c.style.transition = 'opacity 0.4s ease, transform 0.4s ease'; c.style.opacity = '1'; c.style.transform = 'translateY(0)'; }, i * 60);
  });
}

window.filterProducts = function(cat) {
  currentFilter = cat; displayCount = 12;
  document.querySelectorAll('.chip').forEach(c => { c.classList.toggle('active', c.dataset.filter === cat || (cat==='all'&&c.dataset.filter==='all')); });
  const titles = { all:'All','school-bag':'School Bags','lunch-bag':'Lunch Bags','water-bottle':'Water Bottles','lunch-box':'Lunch Boxes',stationery:'Stationery',accessories:'Accessories' };
  document.getElementById('productsTitle').innerHTML = `${titles[cat]||'All'} <span class="accent">Products</span>`;
  renderProducts();
  document.getElementById('productsSection').scrollIntoView({ behavior:'smooth', block:'start' });
};

window.sortProducts = function() { currentSort = document.getElementById('sortSelect').value; renderProducts(); };
window.setView = function(v) {
  currentView = v;
  document.getElementById('productsGrid').classList.toggle('list-view', v==='list');
  document.getElementById('gridViewBtn').classList.toggle('active', v==='grid');
  document.getElementById('listViewBtn').classList.toggle('active', v==='list');
};
window.loadMore = function() { displayCount += 8; renderProducts(); };
window.scrollToDeals = function() { document.getElementById('dealsSection').scrollIntoView({ behavior:'smooth' }); };

// ─── PRODUCT MODAL ────────────────────────────────────────────────────────────
window.openModal = function(id) {
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;
  modalQty = 1;
  const discount = Math.round((1 - prod.price / prod.mrp) * 100);
  const stars = '★'.repeat(Math.floor(prod.rating)) + '☆'.repeat(5-Math.floor(prod.rating));
  const inWishlist = wishlist.includes(prod.id);
  document.getElementById('modalContent').innerHTML = `
    <div class="modal-grid">
      <div class="modal-image">${prod.emoji}</div>
      <div class="modal-info">
        <div class="card-category">${prod.category.replace(/-/g,' ').toUpperCase()}</div>
        <h2>${prod.name}</h2>
        <div class="modal-rating">
          <span class="modal-stars">${stars}</span>
          <strong>${prod.rating}</strong>
          <span>(${prod.reviews.toLocaleString()} reviews)</span>
        </div>
        <div class="modal-price">
          <span class="price">₹${prod.price}</span>
          <span class="mrp">₹${prod.mrp}</span>
          <span class="disc">${discount}% OFF</span>
        </div>
        <p class="modal-desc">${prod.description}</p>
        <div class="modal-features">
          ${prod.features.map(f => `<span class="modal-feat">✓ ${f}</span>`).join('')}
        </div>
        <div class="modal-qty">
          <label>Qty:</label>
          <div class="modal-qty-ctrl">
            <button onclick="changeModalQty(-1)">−</button>
            <span id="modalQtyDisplay">1</span>
            <button onclick="changeModalQty(1)">+</button>
          </div>
        </div>
        <div class="modal-actions">
          <button class="modal-add-cart" onclick="addToCart(null,${prod.id},modalQty)"><i class="fa fa-cart-plus"></i> Add to Cart</button>
          <button class="modal-buy-now" onclick="buyNow(null,${prod.id})">Buy Now</button>
        </div>
        <button class="card-wishlist ${inWishlist?'active':''}" style="position:relative;margin-top:10px;display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:10px;border:2px solid #e5e7f0;background:#fff;width:100%;justify-content:center" onclick="toggleWishlist(event,${prod.id})">
          <i class="fa${inWishlist?'s':'r'} fa-heart" style="color:#e53935"></i> ${inWishlist?'Remove from':'Add to'} Wishlist
        </button>
      </div>
    </div>`;
  document.getElementById('modalOverlay').classList.add('active');
  document.getElementById('productModal').classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.changeModalQty = function(delta) {
  modalQty = Math.max(1, modalQty + delta);
  const el = document.getElementById('modalQtyDisplay');
  if (el) el.textContent = modalQty;
};

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.getElementById('productModal').classList.remove('active');
  document.body.style.overflow = '';
}

// ─── SIDEBAR CONTROLS ─────────────────────────────────────────────────────────
function openCart() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('active');
  document.body.style.overflow = '';
}
function openWishlist() {
  updateWishlistUI();
  document.getElementById('wishlistSidebar').classList.add('open');
  document.getElementById('wishlistOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeWishlist() {
  document.getElementById('wishlistSidebar').classList.remove('open');
  document.getElementById('wishlistOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// ─── HERO SLIDER ──────────────────────────────────────────────────────────────
function startSlider() { slideTimer = setInterval(() => changeSlide(1), 5000); }
window.changeSlide = function(dir) {
  clearInterval(slideTimer);
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.dot');
  slides[slideIndex].classList.remove('active'); dots[slideIndex].classList.remove('active');
  slideIndex = (slideIndex + dir + slides.length) % slides.length;
  slides[slideIndex].classList.add('active'); dots[slideIndex].classList.add('active');
  startSlider();
};
window.goToSlide = function(i) {
  clearInterval(slideTimer);
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.dot');
  slides[slideIndex].classList.remove('active'); dots[slideIndex].classList.remove('active');
  slideIndex = i;
  slides[slideIndex].classList.add('active'); dots[slideIndex].classList.add('active');
  startSlider();
};

// ─── COUNTDOWN ────────────────────────────────────────────────────────────────
function startCountdown() {
  let total = 8*3600+32*60+45;
  setInterval(() => {
    if (total <= 0) total = 24*3600;
    total--;
    document.getElementById('cd-h').textContent = String(Math.floor(total/3600)).padStart(2,'0');
    document.getElementById('cd-m').textContent = String(Math.floor((total%3600)/60)).padStart(2,'0');
    document.getElementById('cd-s').textContent = String(total%60).padStart(2,'0');
  }, 1000);
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
window.showToast = function(msg, type = '') {
  const tc = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = msg;
  tc.appendChild(t);
  setTimeout(() => t.remove(), 3000);
};

// ─── NEWSLETTER ───────────────────────────────────────────────────────────────
window.subscribeNewsletter = function() {
  const email = document.getElementById('newsletterEmail').value;
  if (!email || !email.includes('@')) { showToast('⚠️ Please enter a valid email', 'error'); return; }
  document.getElementById('newsletterSuccess').style.display = 'block';
  document.getElementById('newsletterEmail').value = '';
  showToast('🎉 Subscribed! Check your inbox', 'success');
};

// ─── SCROLL ANIMATIONS ────────────────────────────────────────────────────────
function initScrollAnimations() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.fade-up').forEach(el => obs.observe(el));
}

// ─── EVENT BINDINGS ───────────────────────────────────────────────────────────
function bindEvents() {
  // Cart
  document.getElementById('cartBtn').addEventListener('click', e => { e.preventDefault(); openCart(); });
  document.getElementById('closeCart').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('continueShopping').addEventListener('click', closeCart);

  // Wishlist
  document.getElementById('wishlistBtn').addEventListener('click', e => { e.preventDefault(); openWishlist(); });
  document.getElementById('closeWishlist').addEventListener('click', closeWishlist);
  document.getElementById('wishlistOverlay').addEventListener('click', closeWishlist);

  // Product modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', closeModal);

  // Auth modal
  document.getElementById('authOverlay').addEventListener('click', closeAuthModal);
  document.getElementById('authModalClose').addEventListener('click', closeAuthModal);

  // Checkout modal
  document.getElementById('checkoutClose').addEventListener('click', closeCheckoutModal);
  document.getElementById('checkoutOverlay').addEventListener('click', closeCheckoutModal);

  // Orders modal
  document.getElementById('ordersClose').addEventListener('click', closeOrdersModal);
  document.getElementById('ordersOverlay').addEventListener('click', closeOrdersModal);

  // Profile modal
  document.getElementById('profileClose').addEventListener('click', closeProfileModal);
  document.getElementById('profileOverlay').addEventListener('click', closeProfileModal);

  // Success modal
  document.getElementById('successOverlay').addEventListener('click', closeSuccessModal);

  // Account button
  document.getElementById('accountBtn').addEventListener('click', e => {
    e.preventDefault();
    if (!currentUser) { openAuthModal(); return; }
    const dd = document.getElementById('accountDropdown');
    dd.classList.toggle('open');
    if (dd.classList.contains('open')) {
      setTimeout(() => document.addEventListener('click', closeDropdownOutside, { once: true }), 10);
    }
  });

  // Orders nav
  document.getElementById('ordersNavBtn').addEventListener('click', e => { e.preventDefault(); openOrdersModal(); });

  // Search
  document.getElementById('searchBtn').addEventListener('click', () => { displayCount = 20; renderProducts(); document.getElementById('productsSection').scrollIntoView({behavior:'smooth'}); });
  document.getElementById('searchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { displayCount = 20; renderProducts(); document.getElementById('productsSection').scrollIntoView({behavior:'smooth'}); }
  });

  // Hamburger
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('mainNav').classList.toggle('open');
  });

  // Nav links
  document.querySelectorAll('[data-category]').forEach(el => {
    el.addEventListener('click', e => {
      const cat = el.dataset.category;
      if (cat && cat !== 'deals' && cat !== 'new') {
        e.preventDefault();
        const map = { bags:'school-bag', lunch:'lunch-bag', 'water-bottle':'water-bottle', stationery:'stationery' };
        filterProducts(map[cat] || cat);
      }
    });
  });

  // Address type buttons
  document.querySelectorAll('.addr-type').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.addr-type').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedAddrType = btn.dataset.type;
    });
  });

  // Scroll events
  window.addEventListener('scroll', () => {
    document.getElementById('backTop').classList.toggle('visible', window.scrollY > 400);
    document.querySelectorAll('.fade-up').forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight - 60) el.classList.add('visible');
    });
  });
}

function closeDropdownOutside(e) {
  if (!document.getElementById('accountDropdown').contains(e.target) &&
      !document.getElementById('accountBtn').contains(e.target)) {
    closeAccountDropdown();
  }
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (!firebaseReady) {
    loadLocal();
    renderAccountDropdown(false, null);
  }
  renderDeals();
  renderProducts();
  updateCartUI();
  updateWishlistUI();
  startSlider();
  startCountdown();
  initScrollAnimations();
  bindEvents();
});
