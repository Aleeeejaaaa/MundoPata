// ============================================================
//  app.js — Lógica compartida de MundoPata
// ============================================================

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'success') {
    // Crear contenedor si no existe
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    toast.innerHTML = `<span class="toast-icon">${icons[type] || '✅'}</span><span>${message}</span>`;

    container.appendChild(toast);

    // Animar entrada
    requestAnimationFrame(() => toast.classList.add('toast-show'));

    // Auto-remover
    setTimeout(() => {
        toast.classList.remove('toast-show');
        toast.addEventListener('transitionend', () => toast.remove());
    }, 3000);
}

// --- HASH SIMPLE (SHA-256 via Web Crypto API) ---
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// --- GESTIÓN DE USUARIOS ---
function getUsersList() {
    return JSON.parse(localStorage.getItem('pataUsersList')) || [];
}

function saveUsersList(list) {
    localStorage.setItem('pataUsersList', JSON.stringify(list));
}

function getCurrentUser() {
    return localStorage.getItem('pataUser');
}

async function handleRegister(event) {
    event.preventDefault();

    const user  = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pass  = document.getElementById('reg-password').value;

    if (pass.length < 6) {
        showToast('La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
    }

    const usersList = getUsersList();
    if (usersList.find(u => u.username === user)) {
        showToast('Ese nombre de usuario ya está registrado.', 'error');
        return;
    }

    const hashed = await hashPassword(pass);
    usersList.push({ username: user, email: email, password: hashed });
    saveUsersList(usersList);

    showToast('¡Registro exitoso! Ahora podés ingresar.', 'success');
    showTab('login');
    document.getElementById('register-form').reset();
}

async function handleLogin(event) {
    event.preventDefault();

    const userIn = document.getElementById('username').value.trim();
    const passIn = document.getElementById('password').value;
    const hashed = await hashPassword(passIn);

    const usersList = getUsersList();
    const validUser = usersList.find(u => u.username === userIn && u.password === hashed);

    if (validUser) {
        localStorage.setItem('pataUser', userIn);
        checkUserStatus();
        closeLogin();
        showToast(`¡Bienvenido de nuevo, ${userIn}! 🐾`, 'success');
    } else {
        showToast('Usuario o contraseña incorrectos.', 'error');
    }
}

function logout() {
    localStorage.removeItem('pataUser');
    localStorage.removeItem('mundoPataCart');
    showToast('Sesión cerrada. ¡Hasta pronto! 🐾', 'info');
    setTimeout(() => { window.location.href = 'index.html'; }, 1200);
}

function checkUserStatus() {
    const savedUser = getCurrentUser();

    const userInfo      = document.getElementById('user-info');
    const welcomeSpan   = document.getElementById('user-welcome');
    const loginLink     = document.getElementById('login-link');
    const purchasesLink = document.getElementById('my-purchases-link');

    if (savedUser) {
        if (welcomeSpan)   welcomeSpan.innerText = `Hola, ${savedUser}`;
        if (userInfo)      userInfo.style.display = 'flex';
        if (purchasesLink) purchasesLink.style.display = 'inline';
        if (loginLink)     loginLink.style.display = 'none';
    } else {
        if (userInfo)      userInfo.style.display = 'none';
        if (purchasesLink) purchasesLink.style.display = 'none';
        if (loginLink)     loginLink.style.display = 'inline';
    }
}

// --- MODAL LOGIN ---
function openLogin() {
    const modal = document.getElementById('login-modal');
    if (modal) modal.style.display = 'flex';
}

function closeLogin() {
    const modal = document.getElementById('login-modal');
    if (modal) modal.style.display = 'none';
}

function showTab(tab) {
    const loginForm    = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const btns         = document.querySelectorAll('.tab-btn');

    if (tab === 'login') {
        loginForm.style.display    = 'block';
        registerForm.style.display = 'none';
        btns[0].classList.add('active');
        btns[1].classList.remove('active');
    } else {
        loginForm.style.display    = 'none';
        registerForm.style.display = 'block';
        btns[1].classList.add('active');
        btns[0].classList.remove('active');
    }
}

// Cerrar modal al hacer clic fuera
window.addEventListener('click', function (e) {
    const modal = document.getElementById('login-modal');
    if (modal && e.target === modal) closeLogin();
});

// --- CARRITO ---
function getCart() {
    return JSON.parse(localStorage.getItem('mundoPataCart')) || [];
}

function saveCart(cart) {
    localStorage.setItem('mundoPataCart', JSON.stringify(cart));
}

function updateCartCount() {
    const cart  = getCart();
    const total = cart.reduce((acc, item) => acc + item.cantidad, 0);
    const el    = document.getElementById('cart-count');
    if (el) el.innerText = total;
}

function addToCart(productName, price) {
    const currentUser = getCurrentUser();

    if (!currentUser) {
        showToast('Debes iniciar sesión para comprar.', 'warning');
        openLogin();
        return;
    }

    const cart    = getCart();
    const existing = cart.find(item => item.name === productName);

    if (existing) {
        existing.cantidad += 1;
    } else {
        cart.push({ name: productName, price: price, cantidad: 1 });
    }

    saveCart(cart);
    updateCartCount();

    // Feedback visual en el botón
    const btns = document.querySelectorAll('.btn-add-cart');
    btns.forEach(btn => {
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(productName.replace(/'/g, "\\'"))) {
            const original = btn.innerText;
            btn.innerText   = '✓ Agregado';
            btn.disabled    = true;
            btn.style.backgroundColor = '#00a650';
            btn.style.color           = 'white';
            btn.style.borderColor     = '#00a650';
            setTimeout(() => {
                btn.innerText   = original;
                btn.disabled    = false;
                btn.style.backgroundColor = '';
                btn.style.color           = '';
                btn.style.borderColor     = '';
            }, 1500);
        }
    });

    showToast(`${productName} agregado al carrito 🛒`, 'success');
}

// --- HISTORIAL DE COMPRAS ---
function getPurchaseHistory() {
    return JSON.parse(localStorage.getItem('pataPurchaseHistory')) || [];
}

function savePurchaseHistory(history) {
    localStorage.setItem('pataPurchaseHistory', JSON.stringify(history));
}

function finalizePurchase() {
    const user = getCurrentUser();
    if (!user) {
        showToast('Debes iniciar sesión para finalizar la compra.', 'warning');
        setTimeout(() => { window.location.href = 'index.html'; }, 1500);
        return;
    }

    const cart = getCart();
    if (cart.length === 0) {
        showToast('Tu carrito está vacío.', 'warning');
        return;
    }

    const total = cart.reduce((acc, item) => acc + item.price * item.cantidad, 0);

    const purchase = {
        id:    Date.now(),
        user:  user,
        date:  new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }),
        items: [...cart],
        total: total,
        status: 'En camino'
    };

    const history = getPurchaseHistory();
    history.unshift(purchase); // más reciente primero
    savePurchaseHistory(history);

    // Vaciar carrito
    localStorage.removeItem('mundoPataCart');
    updateCartCount();

    showToast(`¡Gracias por tu compra, ${user}! 🎉`, 'success');
    setTimeout(() => { window.location.href = 'compras.html'; }, 1800);
}
