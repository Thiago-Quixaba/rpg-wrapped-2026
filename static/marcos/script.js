(() => {
    'use strict';
    const slides = [...document.querySelectorAll('.slide')];
    const segments = [...document.querySelectorAll('.segment')];
    const previous = document.querySelector('#previous');
    const next = document.querySelector('#next');
    const counter = document.querySelector('#counter');
    const story = document.querySelector('#story');
    let current = 0;
    let touchStart = null;

    function show(index) {
        if (!Number.isInteger(index) || index < 0 || index >= slides.length || index === current) return;
        const focused = slides[current].contains(document.activeElement);
        slides[current].classList.remove('active');
        slides[current].hidden = true;
        current = index;
        slides[current].hidden = false;
        slides[current].classList.add('active');
        story.scrollTop = 0;
        window.scrollTo(0, 0);
        segments.forEach((segment, i) => {
            segment.classList.toggle('seen', i < current);
            segment.classList.toggle('current', i === current);
            if (i === current) segment.setAttribute('aria-current', 'step');
            else segment.removeAttribute('aria-current');
        });
        updateControls();
        counter.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        if (focused) {
            const heading = slides[current].querySelector('h1, h2');
            heading.tabIndex = -1;
            heading.focus({preventScroll: true});
        } else if (document.activeElement === next && next.disabled) {
            (previous.hidden ? download : previous).focus();
        } else if (document.activeElement === previous && previous.disabled) {
            (next.hidden ? slides[current].querySelector(".primary") : next).focus();
        }
    }
    document.querySelectorAll('[data-go]').forEach(button => {
        button.addEventListener('click', () => show(Number(button.dataset.go)));
    });
    previous.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    document.addEventListener('keydown', event => {
        if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === 'ArrowRight') show(current + 1);
        if (event.key === 'ArrowLeft') show(current - 1);
    });
    story.addEventListener('touchstart', event => {
        if (event.touches.length !== 1 || event.target.closest('button')) return;
        touchStart = {x: event.touches[0].clientX, y: event.touches[0].clientY};
    }, {passive: true});
    story.addEventListener('touchend', event => {
        if (!touchStart) return;
        const dx = event.changedTouches[0].clientX - touchStart.x;
        const dy = event.changedTouches[0].clientY - touchStart.y;
        touchStart = null;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) show(current + (dx < 0 ? 1 : -1));
    }, {passive: true});
    story.addEventListener('touchcancel', () => { touchStart = null; }, {passive: true});

    // Exporta apenas a tela em exibição, sem os botões de navegação.
    const controls = document.querySelector('.controls');
    const download = document.querySelector('#download');
    const share = document.querySelector('#share');
    const status = document.querySelector('#export-status');

    // Não ofereça compartilhamento por link nem um botão sem suporte a arquivos.
    function supportsImageShare() {
        try {
            const probe = new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'wrapped.png', {type: 'image/png'});
            return window.isSecureContext && typeof navigator.share === 'function' &&
                typeof navigator.canShare === 'function' && navigator.canShare({files: [probe]});
        } catch {
            return false;
        }
    }

    let imageShareAvailable = supportsImageShare();

    function updateControls() {
        controls.hidden = current === 0;
        share.hidden = !imageShareAvailable;
        previous.hidden = current < 2;
        next.hidden = current === 0;
        previous.disabled = current < 2;
        next.disabled = current === slides.length - 1;
        status.hidden = true;
    }

    function notify(message) {
        status.textContent = message;
        status.hidden = !message;
    }

    function copyStyle(style, target) {
        for (const property of style) {
            if (/^(animation|transition|-(webkit|moz)-animation|-(webkit|moz)-transition)/.test(property)) continue;
            target.setProperty(property, style.getPropertyValue(property));
        }
        target.setProperty('animation', 'none');
        target.setProperty('transition', 'none');
        target.setProperty('-webkit-text-size-adjust', 'none');
        target.setProperty('text-size-adjust', 'none');
    }

    async function captureSlide(slide) {
        await document.fonts.ready;
        await Promise.allSettled(slide.getAnimations({subtree: true}).map(animation => animation.finished));
        const width = Math.ceil(slide.getBoundingClientRect().width);
        const height = Math.ceil(slide.getBoundingClientRect().height);
        if (!width || !height) throw new Error('Tela não visível.');

        // A cópia dos estilos computados preserva o layout responsivo atual.
        const clone = slide.cloneNode(true);
        const sources = [slide, ...slide.querySelectorAll('*')];
        const copies = [clone, ...clone.querySelectorAll('*')];
        const pseudoRules = [];
        sources.forEach((element, i) => {
            const copy = copies[i];
            copyStyle(getComputedStyle(element), copy.style);
            copy.setAttribute('data-export-id', String(i));
            for (const pseudo of ['::before', '::after']) {
                const computed = getComputedStyle(element, pseudo);
                if (computed.content === 'none' || computed.content === 'normal') continue;
                const temp = document.createElement('span');
                copyStyle(computed, temp.style);
                pseudoRules.push(`[data-export-id="${i}"]${pseudo}{${temp.style.cssText}}`);
            }
            if (element instanceof HTMLProgressElement) {
                const bar = document.createElement('div');
                bar.style.cssText = copy.style.cssText;
                bar.style.background = '#3f168f';
                const fill = document.createElement('div');
                fill.style.cssText = `height:100%;width:${element.value / element.max * 100}%;background:#d5ff40;border-radius:inherit;`;
                bar.append(fill);
                copy.replaceWith(bar);
            }
        });

        if (slide.classList.contains('finale')) {
            const flow = clone.querySelectorAll('.finale-content, .finale-layout, .finale-message, .recap, .recap-grid, .recap-group, .recap-group dl, .recap-group dl > div, .recap-group dt, .recap-group dd');
            flow.forEach(element => {
                for (const property of ['height', 'block-size', 'min-height', 'min-block-size', 'max-height', 'max-block-size']) {
                    element.style.removeProperty(property);
                }
                element.style.setProperty('height', 'auto');
                element.style.setProperty('min-height', '0');
                element.style.setProperty('max-height', 'none');
                if (element.matches('.finale-layout, .recap-grid, .recap-group dl, .recap-group dl > div')) {
                    element.style.setProperty('grid-template-rows', 'none');
                    element.style.setProperty('grid-auto-rows', 'auto');
                }
                if (element.matches('.recap-grid, .recap-group, .recap-group dl, .recap-group dl > div, .recap-group dt, .recap-group dd')) {
                    for (const property of ['width', 'inline-size', 'min-width', 'min-inline-size', 'max-width', 'max-inline-size']) {
                        element.style.removeProperty(property);
                    }
                    element.style.setProperty('width', 'auto');
                    element.style.setProperty('min-width', '0');
                    element.style.setProperty('max-width', 'none');
                }
                if (element.matches('.recap-group dl > div') && element.closest('.recap-group') !== clone.querySelector('.recap-group')) {
                    element.style.setProperty('grid-template-columns', 'minmax(0, 1fr) max-content');
                }
            });
        }

        clone.style.setProperty('width', `${width}px`);
        clone.style.setProperty('height', `${height}px`);
        clone.style.setProperty('min-height', '0');
        clone.style.setProperty('max-height', 'none');
        clone.style.setProperty('margin', '0');
        clone.style.setProperty('position', 'relative');
        clone.querySelectorAll('button').forEach(button => { button.style.visibility = 'hidden'; });
        const wrapper = document.createElement('div');
        wrapper.style.cssText = `width:${width}px;height:${height}px;margin:0;overflow:hidden;-webkit-text-size-adjust:none;text-size-adjust:none;`;
        const styles = document.createElement('style');
        styles.textContent = pseudoRules.join('\n');
        wrapper.append(styles, clone);
        const markup = new XMLSerializer().serializeToString(wrapper);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
        const image = new Image();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        });
        const scale = Math.min(3, Math.max(2, window.devicePixelRatio || 1), 4096 / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG indisponível.')), 'image/png'));
    }

    function filename(index) {
        const name = document.querySelector('.cover-name').textContent.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return `rpg-wrapped-2026-${name}-tela-${index + 1}.png`;
    }

    const dialog = document.querySelector('#share-dialog');
    const shareInfo = document.querySelector('#share-info');
    const nativeButton = document.querySelector('#share-native');
    const saveImage = document.querySelector('#share-save');
    const preview = document.querySelector('#share-preview');
    let preparedFile = null;
    let preparedURL = null;
    let preparation = 0;

    function clearShare() {
        preparation++;
        preparedFile = null;
        if (preparedURL) URL.revokeObjectURL(preparedURL);
        preparedURL = null;
        preview.removeAttribute('src');
        preview.hidden = true;
        saveImage.removeAttribute('href');
        saveImage.hidden = true;
        nativeButton.hidden = true;
        nativeButton.disabled = false;
    }

    async function openShare() {
        if (current === 0 || dialog.open || !imageShareAvailable) return;
        const index = current;
        clearShare();
        const attempt = preparation;
        shareInfo.textContent = 'Preparando a imagem desta tela…';
        dialog.showModal();
        try {
            const blob = await captureSlide(slides[index]);
            if (attempt !== preparation || !dialog.open) return;
            preparedFile = new File([blob], filename(index), {type: 'image/png'});
            preparedURL = URL.createObjectURL(blob);
            preview.src = preparedURL;
            preview.hidden = false;
            saveImage.href = preparedURL;
            saveImage.download = preparedFile.name;
            saveImage.hidden = false;
            let supported = false;
            try {
                supported = typeof navigator.share === 'function' &&
                    typeof navigator.canShare === 'function' &&
                    navigator.canShare({files: [preparedFile]});
            } catch {}
            nativeButton.hidden = !supported;
            if (!supported) {
                imageShareAvailable = false;
                share.hidden = true;
            }
            if (supported) {
                shareInfo.textContent = 'Toque em Enviar imagem e escolha WhatsApp, Instagram, TikTok ou outro aplicativo disponível no seu celular.';
            } else if (!window.isSecureContext) {
                shareInfo.textContent = 'O envio direto precisa de HTTPS. Por enquanto, baixe a imagem e envie pelo aplicativo desejado.';
            } else {
                shareInfo.textContent = 'Este navegador não permite enviar imagens pelo menu nativo. Baixe o PNG e anexe no WhatsApp, Instagram ou TikTok. No celular, tente um navegador compatível.';
            }
        } catch (error) {
            console.error('Preparação da imagem:', error);
            if (attempt === preparation && dialog.open) shareInfo.textContent = 'Não foi possível gerar o PNG neste navegador. Tente novamente em outro navegador ou faça uma captura de tela.';
        }
    }

    // A imagem já existe quando o usuário clica: preserva a ativação do navegador.
    nativeButton.addEventListener('click', async () => {
        if (!preparedFile || nativeButton.disabled) return;
        const attempt = preparation;
        nativeButton.disabled = true;
        try {
            // Envia somente o arquivo PNG. Nenhum texto ou URL é compartilhado.
            await navigator.share({files: [preparedFile]});
        } catch (error) {
            if (error.name !== 'AbortError' && attempt === preparation && dialog.open) {
                shareInfo.textContent = 'Não foi possível abrir o menu de compartilhamento. Tente novamente ou baixe a imagem para enviar pelo aplicativo.';
            }
        } finally {
            if (attempt === preparation && dialog.open) nativeButton.disabled = false;
        }
    });
    document.querySelector('#share-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { if (!dialog.open) clearShare(); });

    async function downloadSlide() {
        const index = current;
        if (index === 0) return;
        download.disabled = true;
        notify('');
        try {
            const blob = await captureSlide(slides[index]);
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename(index);
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
            notify('Imagem pronta para baixar!');
        } catch (error) {
            console.error('Exportação:', error);
            notify('Não foi possível gerar a imagem neste navegador. Tente novamente ou use uma captura de tela.');
        } finally {
            download.disabled = false;
        }
    }

    download.addEventListener('click', downloadSlide);
    share.addEventListener('click', openShare);
    updateControls();
    const initial = /^#tela-([2-8])$/.exec(location.hash);
    if (initial) show(Number(initial[1]) - 1);
})();
