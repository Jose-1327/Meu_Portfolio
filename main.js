/* =========================================================
   JOSÉ MORAIS — PORTFÓLIO
   Interações: fundo de rede, topologia animada, digitação, contadores,
   filtros de certificações, menu, scroll spy e animações.
========================================================= */

(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    document.documentElement.classList.add('js');

    /* ---------- Ano do rodapé ---------- */
    const ano = $('#ano');
    if (ano) ano.textContent = new Date().getFullYear();

    /* =====================================================
       FUNDO: REDE DE NÓS CONECTADOS
    ===================================================== */
    function initNetwork() {
        const canvas = $('#network-bg');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const mouse = { x: -9999, y: -9999 };
        const LINK = 140;
        const MOUSE_LINK = 190;
        let nodes = [];
        let w = 0;
        let h = 0;
        let raf = null;

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Menos nós em telas pequenas: o custo cresce com o quadrado da quantidade
            const max = w < 768 ? 36 : 90;
            const count = Math.min(max, Math.floor((w * h) / 16000));
            nodes = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                r: Math.random() * 1.6 + 0.8,
            }));
        }

        function draw() {
            ctx.clearRect(0, 0, w, h);

            for (let i = 0; i < nodes.length; i++) {
                const a = nodes[i];

                for (let j = i + 1; j < nodes.length; j++) {
                    const b = nodes[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const d = Math.hypot(dx, dy);
                    if (d < LINK) {
                        ctx.strokeStyle = `rgba(34, 211, 238, ${0.16 * (1 - d / LINK)})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }

                const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
                if (md < MOUSE_LINK) {
                    ctx.strokeStyle = `rgba(0, 255, 204, ${0.35 * (1 - md / MOUSE_LINK)})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }

                ctx.fillStyle = 'rgba(125, 225, 245, 0.7)';
                ctx.beginPath();
                ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function step() {
            for (const n of nodes) {
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > w) n.vx *= -1;
                if (n.y < 0 || n.y > h) n.vy *= -1;
            }
            draw();
            raf = requestAnimationFrame(step);
        }

        resize();

        if (reduceMotion) {
            draw();
            window.addEventListener('resize', () => { resize(); draw(); });
            return;
        }

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(resize, 150);
        });

        window.addEventListener('pointermove', (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });
        document.addEventListener('pointerleave', () => {
            mouse.x = mouse.y = -9999;
        });

        // Pausa quando a aba não está visível (economiza CPU/bateria)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelAnimationFrame(raf);
                raf = null;
            } else if (!raf) {
                step();
            }
        });

        step();
    }

    /* =====================================================
       DIGITAÇÃO DO CARGO (alterna palavras)
    ===================================================== */
    async function initTyped() {
        const el = $('.typed');
        if (!el || reduceMotion) return;

        let words;
        try {
            words = JSON.parse(el.dataset.words);
        } catch {
            return;
        }

        let i = 0;
        // eslint-disable-next-line no-constant-condition
        while (true) {
            await sleep(2200);
            const current = words[i];
            for (let c = current.length; c >= 0; c--) {
                el.textContent = current.slice(0, c);
                await sleep(28);
            }
            i = (i + 1) % words.length;
            const next = words[i];
            await sleep(250);
            for (let c = 1; c <= next.length; c++) {
                el.textContent = next.slice(0, c);
                await sleep(55);
            }
        }
    }

    /* =====================================================
       TOPOLOGIA: pausa as animações SVG quando não visíveis
       (ou sempre, para quem prefere menos movimento)
    ===================================================== */
    function initTopology() {
        const svg = $('.topology');
        if (!svg || typeof svg.pauseAnimations !== 'function') return;

        if (reduceMotion) {
            svg.pauseAnimations();
            svg.setCurrentTime(0.9); // pacotes parados no meio dos links
            return;
        }

        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) svg.unpauseAnimations();
            else svg.pauseAnimations();
        });
        io.observe(svg);
    }

    /* =====================================================
       CONTADORES (stats)
    ===================================================== */
    function computeStat(el) {
        switch (el.dataset.count) {
            case 'years': {
                const [y, m] = el.dataset.since.split('-').map(Number);
                const now = new Date();
                const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
                return Math.max(1, Math.floor(months / 12));
            }
            case 'jobs':    return $$('.timeline-item:not(.grouped), .job-role').length;
            case 'courses': return $$('.edu-card').length;
            default:        return 0;
        }
    }

    function initStats() {
        const nums = $$('.stat-num');
        if (!nums.length) return;

        const animate = (el) => {
            const target = computeStat(el);
            if (reduceMotion) {
                el.textContent = target;
                return;
            }
            const duration = 1400;
            const start = performance.now();
            const tick = (t) => {
                const p = Math.min((t - start) / duration, 1);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = Math.round(target * eased);
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };

        const io = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) {
                    animate(e.target);
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.6 });

        nums.forEach((n) => io.observe(n));
    }

    /* =====================================================
       FILTROS DE CURSOS + "VER MAIS"
    ===================================================== */
    function initFilters() {
        const bar = $('.filters');
        const certs = $$('.cert');
        if (!bar || !certs.length) return;

        // Mostra só os primeiros cursos (6 no desktop, 4 no celular); o CSS
        // esconde os marcados com .over enquanto a grade estiver .collapsed.
        // O breakpoint é o mesmo do layout de duas colunas no style.css.
        const mobile = window.matchMedia('(max-width: 640px)');
        const limit = () => (mobile.matches ? 4 : 6);
        const grid = $('#cert-grid');
        const more = $('.cert-more');
        const moreLabel = more && $('.cert-more-label', more);
        let expanded = false;

        function updateMore() {
            if (!grid || !more) return;
            const max = limit();
            const shown = certs.filter((c) => !c.classList.contains('hidden'));
            certs.forEach((c) => c.classList.remove('over'));
            shown.forEach((c, i) => c.classList.toggle('over', i >= max));
            const extra = shown.length - max;
            grid.classList.toggle('collapsed', !expanded);
            more.hidden = extra <= 0;
            more.setAttribute('aria-expanded', String(expanded));
            moreLabel.textContent = expanded ? 'Ver menos' : `Ver mais (${extra})`;
        }

        // Recalcula ao girar o celular ou redimensionar a janela
        mobile.addEventListener('change', updateMore);

        if (more) {
            more.addEventListener('click', () => {
                expanded = !expanded;
                updateMore();
                if (expanded) {
                    // os cards revelados entram com a animação de "pop"
                    $$('.cert.over', grid).forEach((c) => {
                        c.classList.add('visible');
                        c.classList.remove('pop');
                        void c.offsetWidth;
                        c.classList.add('pop');
                    });
                } else {
                    $('#certificacoes').scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        }

        const counts = new Map([['Todos', certs.length]]);
        certs.forEach((c) => {
            const k = c.dataset.issuer;
            counts.set(k, (counts.get(k) || 0) + 1);
        });

        counts.forEach((count, issuer) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'filter-btn';
            btn.dataset.filter = issuer;
            btn.setAttribute('aria-pressed', issuer === 'Todos' ? 'true' : 'false');
            btn.innerHTML = `<span></span><span class="count">${count}</span>`;
            btn.firstChild.textContent = issuer;
            bar.append(btn);
        });

        bar.addEventListener('click', (e) => {
            const btn = e.target.closest('.filter-btn');
            if (!btn) return;
            const f = btn.dataset.filter;

            $$('.filter-btn', bar).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

            certs.forEach((c) => {
                const show = f === 'Todos' || c.dataset.issuer === f;
                c.classList.toggle('hidden', !show);
                c.classList.remove('pop');
                if (show) {
                    c.classList.add('visible');
                    void c.offsetWidth; // reinicia a animação
                    c.classList.add('pop');
                }
            });

            expanded = false;
            updateMore();
        });

        updateMore();
    }

    /* =====================================================
       NAVEGAÇÃO: menu mobile, fundo ao rolar, scroll spy
    ===================================================== */
    function initNav() {
        const nav = $('.nav');
        const toggle = $('.nav-toggle');
        const links = $('#nav-links');
        const progress = $('.scroll-progress');
        const toTop = $('.to-top');

        const onScroll = () => {
            const y = window.scrollY;
            nav?.classList.toggle('scrolled', y > 10);
            toTop?.classList.toggle('show', y > 600);
            if (progress) {
                const max = document.documentElement.scrollHeight - window.innerHeight;
                progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        if (toggle && links) {
            const close = () => {
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Abrir menu');
                links.classList.remove('open');
            };
            toggle.addEventListener('click', () => {
                const open = toggle.getAttribute('aria-expanded') !== 'true';
                toggle.setAttribute('aria-expanded', String(open));
                toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
                links.classList.toggle('open', open);
            });
            links.addEventListener('click', (e) => {
                if (e.target.closest('a')) close();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') close();
            });
            document.addEventListener('click', (e) => {
                if (!nav.contains(e.target)) close();
            });
        }

        // Scroll spy: destaca a seção atual no menu
        const navLinks = $$('.nav-links a[href^="#"]');
        const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
        if (!sections.length) return;

        const spy = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (!e.isIntersecting) return;
                navLinks.forEach((a) => {
                    a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        sections.forEach((s) => spy.observe(s));
    }

    /* =====================================================
       ANIMAÇÃO DE ENTRADA + SPOTLIGHT NOS CARDS
    ===================================================== */
    function initReveal() {
        const items = $$('.reveal');

        if (reduceMotion || !('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('visible'));
            return;
        }

        // Pequeno atraso em cascata entre irmãos
        const groups = new Map();
        items.forEach((el) => {
            const parent = el.parentElement;
            const idx = groups.get(parent) || 0;
            el.style.setProperty('--delay', `${Math.min(idx * 0.07, 0.42)}s`);
            groups.set(parent, idx + 1);
        });

        const io = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) {
                    e.target.classList.add('visible');
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        items.forEach((el) => io.observe(el));
    }

    /* =====================================================
       LIQUID GLASS: luz especular que segue o mouse.
       O reflexo se comporta como numa gota curvada: anda só
       60% do caminho até a borda e tem um brilho refratado
       do lado oposto. A refração das bordas (filtro SVG em
       backdrop-filter) só funciona no Chromium; nos outros
       navegadores fica o vidro desfocado comum.
    ===================================================== */
    function initSpotlight() {
        const chromium = !!navigator.userAgentData?.brands?.some((b) => /Chromium/.test(b.brand));
        if (chromium && CSS.supports('backdrop-filter', 'url(#lg-edge)')) {
            document.documentElement.classList.add('lg-displace');
        }

        const props = ['--mx', '--my', '--sx', '--sy', '--cx', '--cy'];
        let current = null;
        let pending = null;

        const reset = (el) => props.forEach((p) => el.style.removeProperty(p));

        const paint = () => {
            const { el, x, y } = pending;
            pending = null;
            if (el !== current) return; // o mouse já saiu deste elemento
            const r = el.getBoundingClientRect();
            const px = Math.min(Math.max((x - r.left) / r.width, 0), 1) - 0.5;
            const py = Math.min(Math.max((y - r.top) / r.height, 0), 1) - 0.5;
            el.style.setProperty('--mx', `${x - r.left}px`);
            el.style.setProperty('--my', `${y - r.top}px`);
            el.style.setProperty('--sx', `${50 + px * 60}%`);
            el.style.setProperty('--sy', `${50 + py * 60}%`);
            el.style.setProperty('--cx', `${50 - px * 50}%`);
            el.style.setProperty('--cy', `${50 - py * 50}%`);
        };

        document.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const el = e.target.closest?.('.card, .noc');
            if (el !== current) {
                if (current) reset(current);
                current = el;
            }
            if (!el) return;
            if (!pending) requestAnimationFrame(paint);
            pending = { el, x: e.clientX, y: e.clientY };
        });

        document.addEventListener('pointerleave', () => {
            if (current) reset(current);
            current = null;
        });
    }

    /* =====================================================
       PEDIDO DE DIAGNÓSTICO: monta a mensagem e abre o
       WhatsApp ou o e-mail. Nada é enviado a servidor.
    ===================================================== */
    function initQuoteForm() {
        const form = $('.quote-form');
        if (!form) return;

        const WHATSAPP = '5551985175505';
        const EMAIL = 'joseasmorais13@gmail.com';

        form.addEventListener('submit', (e) => {
            e.preventDefault(); // a validação nativa (required) já rodou
            const data = new FormData(form);
            const nome = data.get('nome').trim();
            const perfil = data.get('perfil');
            const servico = data.get('servico');
            const mensagem = (data.get('mensagem') || '').trim();

            const linhas = [
                `Olá, José! Vim pelo seu portfólio e gostaria de um diagnóstico/orçamento.`,
                ``,
                `Nome: ${nome}`,
                `Atendimento para: ${perfil}`,
                `Preciso de: ${servico}`,
            ];
            if (mensagem) linhas.push(``, `Detalhes: ${mensagem}`);
            const texto = linhas.join('\n');

            if (e.submitter?.value === 'email') {
                const assunto = `Pedido de diagnóstico: ${servico}`;
                window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
            } else {
                window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
            }
        });
    }

    /* ---------- Inicialização ---------- */
    initReveal();
    initNav();
    initNetwork();
    initStats();
    initFilters();
    initSpotlight();
    initTyped();
    initTopology();
    initQuoteForm();
})();
