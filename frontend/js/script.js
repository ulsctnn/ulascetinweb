(() => {
    'use strict';

    const STORAGE_KEY = 'ulasweb.lang';
    const DEFAULT_LANG = 'en';

    /* ===== Year ===== */
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* ===== i18n ===== */
    const I18N = window.I18N || {};

    const getLang = () => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && I18N[saved]) return saved;
        return DEFAULT_LANG;
    };

    const applyLang = (lang) => {
        const dict = I18N[lang] || I18N[DEFAULT_LANG] || {};
        document.documentElement.lang = lang;

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key] !== undefined) {
                if (el.tagName === 'TITLE') el.textContent = dict[key];
                else el.textContent = dict[key];
            }
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (dict[key] !== undefined) el.placeholder = dict[key];
        });

        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });

        localStorage.setItem(STORAGE_KEY, lang);
    };

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => applyLang(btn.dataset.lang));
    });

    applyLang(getLang());

    /* ===== Nav: scroll state ===== */
    const nav = document.querySelector('.nav');
    const onScroll = () => {
        if (window.scrollY > 30) nav.classList.add('scrolled');
        else nav.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ===== Mobile menu ===== */
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    const closeMenu = () => {
        toggle.classList.remove('active');
        links.classList.remove('active');
        document.body.style.overflow = '';
    };

    toggle.addEventListener('click', () => {
        const isOpen = toggle.classList.toggle('active');
        links.classList.toggle('active');
        document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    links.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            if (links.classList.contains('active')) closeMenu();
        });
    });

    /* ===== Reveal on scroll ===== */
    const revealEls = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), index * 60);
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

    revealEls.forEach(el => io.observe(el));

    /* ===== Cursor glow ===== */
    const glow = document.querySelector('.cursor-glow');
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;

    if (glow && isFinePointer) {
        let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
        let rafId = null;

        const animate = () => {
            currentX += (targetX - currentX) * 0.12;
            currentY += (targetY - currentY) * 0.12;
            glow.style.transform = `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;
            rafId = requestAnimationFrame(animate);
        };

        document.addEventListener('mousemove', (e) => {
            targetX = e.clientX;
            targetY = e.clientY;
            if (!rafId) animate();
        });

        document.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
        document.addEventListener('mouseenter', () => { glow.style.opacity = '1'; });
    } else if (glow) {
        glow.style.display = 'none';
    }

    /* ===== Smooth anchor scroll with offset ===== */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId === '#') return;
            const target = document.querySelector(targetId);
            if (!target) return;
            e.preventDefault();
            const navHeight = nav.offsetHeight;
            const top = target.getBoundingClientRect().top + window.scrollY - navHeight + 1;
            window.scrollTo({ top, behavior: 'smooth' });
        });
    });

    /* ===== Active nav link on scroll ===== */
    const sections = document.querySelectorAll('section[id]');
    const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');

    const setActiveLink = () => {
        const scrollY = window.scrollY + nav.offsetHeight + 100;
        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');
            const link = document.querySelector(`.nav-links a[href="#${id}"]`);
            if (!link) return;
            if (scrollY >= top && scrollY < top + height) {
                navAnchors.forEach(l => l.style.color = '');
                link.style.color = 'var(--accent)';
            }
        });
    };
    window.addEventListener('scroll', setActiveLink, { passive: true });

    /* ===== Hero parallax ===== */
    const grid = document.querySelector('.grid-overlay');
    const hero = document.querySelector('.hero');
    if (grid && hero && isFinePointer) {
        hero.addEventListener('mousemove', (e) => {
            const { left, top, width, height } = hero.getBoundingClientRect();
            const x = (e.clientX - left) / width - 0.5;
            const y = (e.clientY - top) / height - 0.5;
            grid.style.transform = `translate(${x * 20}px, ${y * 20}px)`;
        });
        hero.addEventListener('mouseleave', () => { grid.style.transform = ''; });
    }

    /* ===== Contact form ===== */
    const form = document.getElementById('contactForm');
    const statusEl = document.getElementById('formStatus');
    const submitBtn = document.getElementById('contactSubmit');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const lang = localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
            const dict = I18N[lang] || I18N[DEFAULT_LANG] || {};

            const data = {
                name: form.name.value.trim(),
                email: form.email.value.trim(),
                subject: form.subject.value.trim(),
                message: form.message.value.trim(),
            };

            statusEl.classList.remove('success', 'error');

            if (!data.name || !data.email || !data.message) {
                statusEl.textContent = dict['contact.form.validation'] || 'Please fill in name, email, and message.';
                statusEl.classList.add('error');
                return;
            }

            const originalLabel = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = dict['contact.form.sending'] || 'Sending...';
            statusEl.textContent = '';

            try {
                const res = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data),
                });
                if (!res.ok) throw new Error('Request failed');
                statusEl.textContent = dict['contact.form.success'] || 'Thanks! Your message has been sent.';
                statusEl.classList.add('success');
                form.reset();
            } catch (err) {
                statusEl.textContent = dict['contact.form.error'] || 'Something went wrong. Please try again.';
                statusEl.classList.add('error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = dict['contact.form.submit'] || originalLabel;
            }
        });
    }
})();
