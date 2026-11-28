import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  setDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCld-HNSspVJcbSP28BCp6rha4s3i8tDRo",
  authDomain: "meu-comercio-a7088.firebaseapp.com",
  projectId: "meu-comercio-a7088",
  storageBucket: "meu-comercio-a7088.firebasestorage.app",
  messagingSenderId: "657815275334",
  appId: "1:657815275334:web:9b9cfbfa8822ce41604747",
  measurementId: "G-3NPHZ8GQEB"
};

const ADMIN_EMAIL = "admin@meucomercio.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const splashScreen = document.getElementById("splash-screen");
const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");
const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email-input");
const passwordInput = document.getElementById("password-input");
const registerBtn = document.getElementById("register-btn");
const authError = document.getElementById("auth-error");
const logoutBtn = document.getElementById("logout-btn");
const userBadge = document.getElementById("user-badge");

const storeNameDisplay = document.getElementById("store-name-display");
const storeLogoDisplay = document.getElementById("store-logo-display");
const toggleStoreEditorBtn = document.getElementById("toggle-store-editor-btn");
const closeStoreEditorBtn = document.getElementById("close-store-editor-btn");
const storeProfilePanel = document.getElementById("store-profile-panel");
const storeProfileForm = document.getElementById("store-profile-form");
const storeNameInput = document.getElementById("store-name-input");
const storeLogoInput = document.getElementById("store-logo-input");
const logoPreviewBox = document.getElementById("logo-preview-box");
const removeLogoBtn = document.getElementById("remove-logo-btn");
const saveStoreBtn = document.getElementById("save-store-btn");
const storeProfileStatus = document.getElementById("store-profile-status");

const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = {
  stock: document.getElementById("tab-stock"),
  sales: document.getElementById("tab-sales"),
  analytics: document.getElementById("tab-analytics")
};
const salesTabBtn = document.getElementById("sales-tab-btn");

const merchantProductCard = document.getElementById("merchant-product-card");
const merchantSaleCard = document.getElementById("merchant-sale-card");
const adminSalesCard = document.getElementById("admin-sales-card");

const productForm = document.getElementById("product-form");
const prodName = document.getElementById("prod-name");
const prodPrice = document.getElementById("prod-price");
const prodStock = document.getElementById("prod-stock");
const prodMinStock = document.getElementById("prod-min-stock");

const stockSearchInput = document.getElementById("stock-search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
const suggestionsBox = document.getElementById("suggestions-box");
const stockCount = document.getElementById("stock-count");

const saleForm = document.getElementById("sale-form");
const saleProduct = document.getElementById("sale-product");
const saleQty = document.getElementById("sale-qty");
const salePreview = document.getElementById("sale-preview");

const productsList = document.getElementById("products-list");
const salesList = document.getElementById("sales-list");
const adminSalesList = document.getElementById("admin-sales-list");

const statDay = document.getElementById("stat-day");
const statWeek = document.getElementById("stat-week");
const statMonth = document.getElementById("stat-month");
const statYear = document.getElementById("stat-year");

const liveClock = document.getElementById("live-clock");

let currentUser = null;
let isAdminUser = false;
let productsCache = [];
let salesCache = [];
let storesMap = {};
let draftLogoDataUrl = "";
let unsubProducts = null;
let unsubSales = null;
let unsubStore = null;

setTimeout(() => {
  splashScreen.classList.add("hidden");
}, 3500);

function updateLiveClock() {
  if (!liveClock) return;
  const now = new Date();
  const weekday = now.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  const dateStr = now.toLocaleDateString("pt-BR");
  const timeStr = now.toLocaleTimeString("pt-BR");
  liveClock.innerHTML = `<span>${weekday}, ${dateStr}</span> · <strong>${timeStr}</strong>`;
}

updateLiveClock();
setInterval(updateLiveClock, 1000);

const formatBRL = (value) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

function renderAvatarBox(container, logoUrl, altText) {
  if (!container) return;
  if (logoUrl) {
    container.innerHTML = `<img src="${logoUrl}" alt="${altText}" />`;
  } else {
    container.innerHTML = `<span class="store-logo-placeholder">🏪</span>`;
  }
}

function applyStoreHeader(name, logoUrl) {
  const finalName = (name || "").trim() || (isAdminUser ? "Painel Geral — Meu Comércio" : "Meu Comércio");
  storeNameDisplay.textContent = finalName;
  renderAvatarBox(storeLogoDisplay, logoUrl || "", finalName);
  renderAvatarBox(logoPreviewBox, draftLogoDataUrl, finalName);
}

function compressImageToDataUrl(file, maxSize = 220, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo de imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida ou corrompida."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

toggleStoreEditorBtn.addEventListener("click", () => {
  if (isAdminUser) return;
  storeProfilePanel.classList.toggle("hidden");
  storeProfileStatus.textContent = "";
});

closeStoreEditorBtn.addEventListener("click", () => {
  storeProfilePanel.classList.add("hidden");
  storeProfileStatus.textContent = "";
});

storeLogoInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  storeProfileStatus.textContent = "Processando imagem...";
  try {
    draftLogoDataUrl = await compressImageToDataUrl(file);
    renderAvatarBox(logoPreviewBox, draftLogoDataUrl, storeNameInput.value || "Logo");
    storeProfileStatus.textContent = "Foto pronta. Clique em Salvar Nome e Foto.";
  } catch (err) {
    storeProfileStatus.textContent = err.message;
  }
});

removeLogoBtn.addEventListener("click", () => {
  draftLogoDataUrl = "";
  storeLogoInput.value = "";
  renderAvatarBox(logoPreviewBox, "", storeNameInput.value || "Logo");
  storeProfileStatus.textContent = "Foto removida do rascunho. Clique em Salvar para confirmar.";
});

storeProfileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || isAdminUser) return;

  const cleanName = storeNameInput.value.trim();
  if (!cleanName) {
    storeProfileStatus.textContent = "Informe o nome do comércio.";
    return;
  }

  saveStoreBtn.disabled = true;
  storeProfileStatus.textContent = "Salvando...";

  try {
    await setDoc(
      doc(db, "stores", currentUser.uid),
      {
        storeName: cleanName,
        logoUrl: draftLogoDataUrl || "",
        ownerId: currentUser.uid,
        ownerEmail: currentUser.email,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    applyStoreHeader(cleanName, draftLogoDataUrl);
    storeProfileStatus.textContent = "Salvo com sucesso!";
  } catch (err) {
    storeProfileStatus.textContent = `Erro ao salvar: ${err.message}`;
  } finally {
    saveStoreBtn.disabled = false;
  }
});

function normalizeText(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function getSimilarityScore(queryStr, candidateName) {
  const q = normalizeText(queryStr);
  const c = normalizeText(candidateName);
  if (!q || !c) return 0;
  if (c === q) return 1;
  if (c.includes(q)) return 0.9;

  const words = c.split(/\s+/);
  let bestWordScore = 0;
  for (const w of words) {
    const distWord = levenshteinDistance(q, w);
    const maxLenWord = Math.max(q.length, w.length, 1);
    bestWordScore = Math.max(bestWordScore, 1 - distWord / maxLenWord);
  }

  const distFull = levenshteinDistance(q, c);
  const maxLenFull = Math.max(q.length, c.length, 1);
  const fullScore = 1 - distFull / maxLenFull;

  return Math.max(fullScore, bestWordScore);
}

function setActiveTab(tabName) {
  if (isAdminUser && tabName === "sales") {
    tabName = "stock";
  }

  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  Object.entries(tabPanels).forEach(([key, panel]) => {
    panel.classList.toggle("hidden", key !== tabName);
  });
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveTab(btn.dataset.tab);
  });
});

function cleanupListeners() {
  if (unsubProducts) {
    unsubProducts();
    unsubProducts = null;
  }
  if (unsubSales) {
    unsubSales();
    unsubSales = null;
  }
  if (unsubStore) {
    unsubStore();
    unsubStore = null;
  }
  productsCache = [];
  salesCache = [];
  storesMap = {};
  draftLogoDataUrl = "";
}

function updateSalePreview() {
  const prod = productsCache.find((p) => p.id === saleProduct.value);
  const qty = Number(saleQty.value || 0);
  const total = prod ? Number(prod.price) * qty : 0;
  salePreview.textContent = `Total: ${formatBRL(total)}`;
}

function renderSaleSelect() {
  const currentSelected = saleProduct.value;
  saleProduct.innerHTML = `<option value="">Selecione um produto...</option>`;

  if (!isAdminUser) {
    for (const p of productsCache) {
      if (Number(p.stock) > 0) {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.stock} em estoque) - ${formatBRL(p.price)}`;
        saleProduct.appendChild(opt);
      }
    }
  }

  if (currentSelected) {
    saleProduct.value = currentSelected;
  }
  updateSalePreview();
}

function getStoreLabel(ownerId, fallbackEmail) {
  const info = storesMap[ownerId];
  if (info?.storeName) return info.storeName;
  return fallbackEmail || ownerId;
}

async function restockProduct(productId, addQty) {
  if (!currentUser || isAdminUser) return;
  const prod = productsCache.find((p) => p.id === productId);
  const qty = Number(addQty);
  if (!prod || !Number.isFinite(qty) || qty <= 0) return;

  const nextStock = Number(prod.stock || 0) + qty;
  await updateDoc(doc(db, "products", productId), {
    stock: nextStock
  });
}

function renderProducts() {
  const rawQuery = stockSearchInput.value || "";
  const normQuery = normalizeText(rawQuery);
  clearSearchBtn.classList.toggle("hidden", !rawQuery.trim());

  productsList.innerHTML = "";
  suggestionsBox.innerHTML = "";
  suggestionsBox.classList.add("hidden");

  if (!productsCache.length) {
    stockCount.textContent = "0 itens";
    productsList.innerHTML = `<li class="list-item"><span class="item-sub">Nenhum produto cadastrado.</span></li>`;
    return;
  }

  let filtered = productsCache;

  if (normQuery) {
    filtered = productsCache.filter((p) => {
      const normName = normalizeText(p.name);
      const normStore = normalizeText(getStoreLabel(p.ownerId, p.ownerEmail));
      return normName.includes(normQuery) || (isAdminUser && normStore.includes(normQuery));
    });
  }

  if (normQuery && filtered.length === 0) {
    const ranked = productsCache
      .map((p) => ({
        product: p,
        score: getSimilarityScore(rawQuery, p.name)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    if (ranked.length > 0) {
      suggestionsBox.classList.remove("hidden");
      const title = document.createElement("div");
      title.className = "suggestions-title";
      title.textContent = `Nada exato para "${rawQuery.trim()}". Você quis dizer:`;

      const chips = document.createElement("div");
      chips.className = "suggestion-chips";

      for (const item of ranked) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "suggestion-chip";
        chip.textContent = item.product.name;
        chip.addEventListener("click", () => {
          stockSearchInput.value = item.product.name;
          renderProducts();
        });
        chips.appendChild(chip);
      }

      suggestionsBox.appendChild(title);
      suggestionsBox.appendChild(chips);
    }

    stockCount.textContent = `0 de ${productsCache.length}`;
    productsList.innerHTML = `<li class="list-item"><span class="item-sub">Nenhum produto encontrado para "${rawQuery.trim()}".</span></li>`;
    return;
  }

  stockCount.textContent = normQuery
    ? `${filtered.length} de ${productsCache.length}`
    : `${productsCache.length} ${productsCache.length === 1 ? "item" : "itens"}`;

  for (const p of filtered) {
    const isLow = Number(p.stock) <= Number(p.minStock ?? 3);
    const li = document.createElement("li");
    li.className = "list-item";

    const infoDiv = document.createElement("div");
    infoDiv.innerHTML = `
      <strong>${p.name}</strong>
      <div class="item-sub">${formatBRL(p.price)}${isAdminUser ? ` · Loja: ${getStoreLabel(p.ownerId, p.ownerEmail)}` : ""}</div>
    `;

    const rightDiv = document.createElement("div");
    rightDiv.className = "stock-item-right";

    const qtyLabel = document.createElement("div");
    qtyLabel.className = isLow ? "low-stock" : "";
    qtyLabel.textContent = `${p.stock} un.${isLow ? " (Baixo)" : ""}`;
    rightDiv.appendChild(qtyLabel);

    if (!isAdminUser) {
      const actionsDiv = document.createElement("div");
      actionsDiv.className = "stock-actions";

      const plusOneBtn = document.createElement("button");
      plusOneBtn.type = "button";
      plusOneBtn.className = "btn restock";
      plusOneBtn.textContent = "+1";
      plusOneBtn.addEventListener("click", () => restockProduct(p.id, 1));

      const restockBtn = document.createElement("button");
      restockBtn.type = "button";
      restockBtn.className = "btn restock";
      restockBtn.textContent = "Repor";
      restockBtn.addEventListener("click", () => {
        const raw = window.prompt(`Quantas unidades deseja adicionar em "${p.name}"?`, "5");
        if (raw === null) return;
        const parsed = Number(raw);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          alert("Digite um número maior que zero.");
          return;
        }
        restockProduct(p.id, parsed);
      });

      actionsDiv.appendChild(plusOneBtn);
      actionsDiv.appendChild(restockBtn);
      rightDiv.appendChild(actionsDiv);
    }

    li.appendChild(infoDiv);
    li.appendChild(rightDiv);
    productsList.appendChild(li);
  }
}

stockSearchInput.addEventListener("input", renderProducts);

clearSearchBtn.addEventListener("click", () => {
  stockSearchInput.value = "";
  renderProducts();
  stockSearchInput.focus();
});

function renderStatsAndSales() {
  salesList.innerHTML = "";
  adminSalesList.innerHTML = "";

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

  let dayTotal = 0;
  let weekTotal = 0;
  let monthTotal = 0;
  let yearTotal = 0;

  const sortedSales = [...salesCache].sort((a, b) => {
    const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return tb - ta;
  });

  if (!sortedSales.length) {
    const emptyHtml = `<li class="list-item"><span class="item-sub">Nenhuma venda registrada.</span></li>`;
    salesList.innerHTML = emptyHtml;
    adminSalesList.innerHTML = emptyHtml;
  }

  for (const s of sortedSales) {
    const ms = s.createdAt?.toMillis ? s.createdAt.toMillis() : now.getTime();
    const total = Number(s.total || 0);

    if (ms >= startOfDay) dayTotal += total;
    if (ms >= startOfWeek) weekTotal += total;
    if (ms >= startOfMonth) monthTotal += total;
    if (ms >= startOfYear) yearTotal += total;

    const dateText = s.createdAt?.toDate
      ? s.createdAt.toDate().toLocaleString("pt-BR")
      : "Agora";

    const li = document.createElement("li");
    li.className = "list-item";
    li.innerHTML = `
      <div>
        <strong>${s.productName}</strong> <span class="item-sub">x${s.quantity}</span>
        <div class="item-sub">${dateText}${isAdminUser ? ` · ${getStoreLabel(s.ownerId, s.ownerEmail)}` : ""}</div>
      </div>
      <strong>${formatBRL(total)}</strong>
    `;

    if (isAdminUser) {
      adminSalesList.appendChild(li);
    } else {
      salesList.appendChild(li);
    }
  }

  statDay.textContent = formatBRL(dayTotal);
  statWeek.textContent = formatBRL(weekTotal);
  statMonth.textContent = formatBRL(monthTotal);
  statYear.textContent = formatBRL(yearTotal);
}

function subscribeData(user) {
  cleanupListeners();
  isAdminUser = user.email === ADMIN_EMAIL;

  userBadge.textContent = isAdminUser
    ? `${user.email} · Admin (Somente leitura)`
    : `${user.email} · Lojista`;

  toggleStoreEditorBtn.classList.toggle("hidden", isAdminUser);
  storeProfilePanel.classList.add("hidden");
  merchantProductCard.classList.toggle("hidden", isAdminUser);
  merchantSaleCard.classList.toggle("hidden", isAdminUser);
  salesTabBtn.classList.toggle("hidden", isAdminUser);
  adminSalesCard.classList.toggle("hidden", !isAdminUser);

  applyStoreHeader("", "");
  setActiveTab("stock");

  if (isAdminUser) {
    unsubStore = onSnapshot(collection(db, "stores"), (snap) => {
      const nextMap = {};
      snap.docs.forEach((d) => {
        nextMap[d.id] = d.data();
      });
      storesMap = nextMap;
      renderProducts();
      renderStatsAndSales();
    });
  } else {
    unsubStore = onSnapshot(doc(db, "stores", user.uid), (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const name = data.storeName || "";
      const logo = data.logoUrl || "";
      storeNameInput.value = name;
      draftLogoDataUrl = logo;
      applyStoreHeader(name, logo);
    });
  }

  const productsQuery = isAdminUser
    ? collection(db, "products")
    : query(collection(db, "products"), where("ownerId", "==", user.uid));

  const salesQuery = isAdminUser
    ? collection(db, "sales")
    : query(collection(db, "sales"), where("ownerId", "==", user.uid));

  unsubProducts = onSnapshot(productsQuery, (snap) => {
    productsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderProducts();
    renderSaleSelect();
  });

  unsubSales = onSnapshot(salesQuery, (snap) => {
    salesCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderStatsAndSales();
  });
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.textContent = "";
  try {
    await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
  } catch (err) {
    authError.textContent = `Erro ao entrar: ${err.message}`;
  }
});

registerBtn.addEventListener("click", async () => {
  authError.textContent = "";
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  if (!email || password.length < 6) {
    authError.textContent = "Informe um e-mail válido e senha com pelo menos 6 caracteres.";
    return;
  }
  try {
    await createUserWithEmailAndPassword(auth, email, password);
  } catch (err) {
    authError.textContent = `Erro ao cadastrar: ${err.message}`;
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || isAdminUser) return;

  const name = prodName.value.trim();
  const price = Number(prodPrice.value);
  const stock = Number(prodStock.value);
  const minStock = Number(prodMinStock.value);

  if (!name || price <= 0 || stock < 0) return;

  await addDoc(collection(db, "products"), {
    name,
    price,
    stock,
    minStock,
    ownerId: currentUser.uid,
    ownerEmail: currentUser.email,
    createdAt: serverTimestamp()
  });

  productForm.reset();
  prodMinStock.value = "3";
});

saleProduct.addEventListener("change", updateSalePreview);
saleQty.addEventListener("input", updateSalePreview);

saleForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || isAdminUser) return;

  const prod = productsCache.find((p) => p.id === saleProduct.value);
  const qty = Number(saleQty.value);
  if (!prod || qty <= 0) return;

  if (qty > Number(prod.stock)) {
    alert("Quantidade maior que o estoque disponível.");
    return;
  }

  const total = Number(prod.price) * qty;

  await addDoc(collection(db, "sales"), {
    productId: prod.id,
    productName: prod.name,
    quantity: qty,
    unitPrice: Number(prod.price),
    total,
    ownerId: currentUser.uid,
    ownerEmail: currentUser.email,
    createdAt: serverTimestamp()
  });

  await updateDoc(doc(db, "products", prod.id), {
    stock: Number(prod.stock) - qty
  });

  saleForm.reset();
  saleQty.value = "1";
  updateSalePreview();
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (user) {
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
    subscribeData(user);
  } else {
    cleanupListeners();
    appView.classList.add("hidden");
    authView.classList.remove("hidden");
  }
});