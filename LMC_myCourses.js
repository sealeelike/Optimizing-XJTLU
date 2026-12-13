// ==UserScript==
// @name         Learningmall Course Enhancements
// @namespace    http://tampermonkey.net/
// @version      5.8.1
// @description  Lightweight course cards and optional local course navigation enhancements.
// @match        *://core.xjtlu.edu.cn/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// ==/UserScript==

(function() {
    'use strict';

    // Menu choices are saved immediately; this page keeps its startup snapshot until reload.
    const options = [
        ['myCourses', 'My Courses', '/my'],
        ['courseEnhancements', 'Course Enhancements', '/course'],
        ['compactSidebar', 'Compact Sidebar'],
        ['treeGuides', 'Tree Guides'],
        ['hoverExpansion', 'Hover Expansion'],
        ['localSidebarState', 'Local Sidebar State'],
        ['fullRowNavigation', 'Full-row Navigation'],
        ['weekOverview', 'Week Overview'],
        ['persistentHighlight', 'Persistent Highlight'],
        ['scrollIsolation', 'Scroll Isolation'],
        ['quickDownload', 'Quick Download']
    ];
    const saved = Object.fromEntries(options.map(([key]) => [key, GM_getValue(`lmc.${key}`, true) !== false]));
    const features = { ...saved };
    features.hoverExpansion = features.hoverExpansion && features.localSidebarState;
    const menuIds = [];
    function renderMenu() {
        menuIds.splice(0).forEach(id => GM_unregisterMenuCommand(id));
        for (const [index, [key, name, path]] of options.entries()) {
            if (index > 1 && !saved.courseEnhancements) continue;
            const dependency = key === 'hoverExpansion' ? (saved.localSidebarState ? ' (requires Local Sidebar State)' : ' (inactive: requires Local Sidebar State)') : '';
            const label = `${index > 1 ? '    ↳ ' : ''}${saved[key] ? '☑' : '☐'} ${name}`;
            const title = `${name}${path ? ` (${path})` : ''}${dependency} — reload to apply`;
            menuIds.push(GM_registerMenuCommand(label, () => {
                saved[key] = !saved[key];
                GM_setValue(`lmc.${key}`, saved[key]);
                renderMenu();
            }, { title }));
        }
    }
    renderMenu();

    if (['/course/section.php', '/course/view.php'].includes(location.pathname)) {
        if (!features.courseEnhancements) return;
        if (document.body) optimizeWeekPage();
        else document.addEventListener('DOMContentLoaded', optimizeWeekPage, { once: true });
        return;
    }

    function optimizeWeekPage() {
        GM_addStyle(`
            ${features.localSidebarState ? `
            /* Local disclosure wins over saved Moodle/Bootstrap collapse state. */
            #courseindex .lmc-index-panel { height: auto !important; transition: none !important; }
            #courseindex [data-lmc-open="false"] > .lmc-index-panel { display: none !important; }
            #courseindex [data-lmc-open="true"] > .lmc-index-panel { display: block !important; }
            #courseindex button.courseindex-chevron {
                border: 0; background: transparent; color: inherit; padding: 0;
                flex-shrink: 0; cursor: pointer; width: 1.5rem; min-height: 1.5rem;
                font: inherit; display: inline-flex; align-items: center; justify-content: center;
                transform: none !important;
            }
            #courseindex button.courseindex-chevron::before { content: none; }
            #courseindex button.courseindex-chevron > span {
                display: block; inline-size: .375rem; block-size: .375rem;
                border-block-start: 1.5px solid; border-inline-end: 1.5px solid;
                transform: rotate(45deg); font-size: 0;
            }
            #courseindex .pageitem > button.courseindex-chevron { color: white; }
            #courseindex button.courseindex-chevron[aria-expanded="true"] > span { transform: rotate(135deg); }
            ` : ''}
            ${features.scrollIsolation ? `
            #theme_boost-drawers-courseindex,
            #theme_boost-drawers-courseindex .drawercontent {
                overscroll-behavior: contain !important;
                overflow-anchor: none;
            }
            ` : ''}
            ${features.compactSidebar ? `
            #courseindex .courseindex-section,
            #courseindex .courseindex-item-content,
            #courseindex [data-for="cmlist"],
            #courseindex .courseindex-item[data-for="cm"]:has(.delegated-section) {
                margin-block: 0 !important;
                padding-block: 0 !important;
                row-gap: 0 !important;
            }
            /* Only visible rows have a fixed size; wrappers and collapse panels stay intrinsic. */
            #courseindex .courseindex-section-title,
            #courseindex .courseindex-item[data-for="cm"]:not(:has(.delegated-section)) {
                box-sizing: border-box;
                display: flex;
                align-items: center;
                block-size: 2rem;
                min-height: 2rem;
                margin-block: 0 !important;
                padding-block: 0.25rem !important;
            }
            ` : ''}
            ${features.treeGuides ? `
            /* Branch geometry follows actual rows, including native uncompressed rows. */
            #courseindex .courseindex-section-title { padding-inline: .75rem !important; }
            #courseindex [data-for="cmlist"] {
                padding-inline-start: 1.5rem !important;
                margin-inline: 0 !important;
                --lmc-guide: #909090;
            }
            #courseindex [data-for="cmlist"]:hover { --lmc-guide: #747474; }
            #courseindex [data-for="cmlist"] > [data-for="cm"] {
                position: relative;
            }
            /* One branch per list item, including delegated wrappers; never on their title again. */
            #courseindex [data-for="cmlist"] > [data-for="cm"]::before,
            #courseindex [data-for="cmlist"] > [data-for="cm"]::after {
                content: "";
                position: absolute;
                inset-inline-start: var(--lmc-guide-x, 0px);
                pointer-events: none;
                border-color: var(--lmc-guide);
                border-style: solid;
                border-width: 0;
            }
            #courseindex [data-for="cmlist"] > [data-for="cm"]::before {
                /* Overlap adjacent segments to avoid fractional-device-pixel seams. */
                top: -1px;
                bottom: calc(-1 * var(--lmc-guide-tail, 1px));
                border-inline-start-width: 2px;
            }
            #courseindex [data-for="cmlist"] > [data-for="cm"]:first-child::before { top: 0; }
            #courseindex [data-for="cmlist"] > [data-for="cm"]:last-child::before {
                bottom: auto;
                height: calc(var(--lmc-branch-y, 1rem) + 1px);
            }
            #courseindex [data-for="cmlist"] > [data-for="cm"]:first-child:last-child::before {
                height: var(--lmc-branch-y, 1rem);
            }
            #courseindex [data-for="cmlist"] > [data-for="cm"]::after {
                top: var(--lmc-branch-y, 1rem);
                width: 0.5rem;
                border-top-width: 2px;
            }
            ` : ''}
            ${features.compactSidebar ? `
            #courseindex .courseindex-link { line-height: 1.35; }
            ` : ''}
            ${features.fullRowNavigation ? `
            #courseindex .courseindex-section-title,
            #courseindex .courseindex-item[data-for="cm"]:not(:has(.delegated-section)) {
                cursor: pointer;
            }
            #courseindex :is(.courseindex-section-title, .courseindex-item[data-for="cm"]:not(:has(.delegated-section))):not(.pageitem):hover {
                background-color: rgba(0, 0, 0, .065);
                border-radius: 0.5rem;
            }
            #courseindex :is(.courseindex-section-title, .courseindex-item[data-for="cm"]:not(:has(.delegated-section))):not(.pageitem):hover > :is(.courseindex-link, .courseindex-chevron) {
                color: #343a40;
            }
            ` : ''}
            ${features.persistentHighlight ? `
            /* Keep Moodle's native target outline at its fully visible first frame. */
            #region-main [id^="section-"]:target,
            body:not(.editing) #region-main [id^="module-"]:target {
                animation-play-state: paused !important;
            }
            ` : ''}
            ${features.localSidebarState || features.fullRowNavigation ? `
            /* Remove mouse-focus rings on structural wrappers, not the active leaf row. */
            #courseindex .courseindex-section:not(:focus-visible),
            #courseindex .courseindex-item:has(.delegated-section):not(:focus-visible) {
                outline: none !important;
                box-shadow: none !important;
            }
            #courseindex .courseindex-section.current {
                border-left-color: transparent !important;
            }
            #courseindex .courseindex-section:focus-visible,
            #courseindex .courseindex-item:focus-visible,
            #courseindex .courseindex-link:focus-visible,
            #courseindex .courseindex-chevron:focus-visible {
                outline: 2px solid currentColor !important;
                outline-offset: 2px;
            }
            ` : ''}
            ${features.quickDownload ? `
            #region-main .lmc-download {
                position: relative;
                z-index: 2;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 24px;
                min-height: 24px;
                margin-inline-start: 0.4rem;
                color: var(--bs-link-color, #7013b5);
                vertical-align: middle;
            }
            #region-main .lmc-download:focus-visible {
                outline: 2px solid currentColor;
                outline-offset: 2px;
            }
            #region-main .lmc-download-status { font-size: 0.85rem; }
            ` : ''}
            ${features.weekOverview ? `
            #region-main [id^="module-"], #region-main .course-section {
                scroll-margin-top: 6rem;
            }
            ` : ''}
        `);

        const sectionSelector = '.courseindex-section[data-id]';
        const localDirectories = new WeakMap();
        const hoverCapable = window.matchMedia?.('(hover: hover)');
        let pointer = null;

        function setDirectoryOpen(section, open) {
            const state = localDirectories.get(section);
            if (!state) return;
            const leave = branchLeaves.get(section);
            if (leave) { clearTimeout(leave.timer); branchLeaves.delete(section); }
            if (!open && state.panel.contains(document.activeElement)) state.button.focus();
            section.dataset.lmcOpen = String(open);
            state.button.setAttribute('aria-expanded', String(open));
            if (!open) section.querySelectorAll('[data-lmc-open="true"]').forEach(child => setDirectoryOpen(child, false));
        }

        function prepareIndex() {
            if (!features.localSidebarState) return;
            for (const section of document.querySelectorAll(`#courseindex ${sectionSelector}`)) {
                const title = section.querySelector(':scope > .courseindex-section-title');
                const panel = section.querySelector(':scope > .courseindex-item-content, :scope > [data-for="cmlist"]');
                if (!title || !panel) continue;
                const previous = localDirectories.get(section);
                if (previous?.panel === panel && previous.button.parentElement === title) continue;
                const native = title.querySelector('.courseindex-chevron');
                const button = document.createElement('button');
                button.type = 'button';
                button.className = native?.className || 'courseindex-chevron';
                if (native?.id) button.id = native.id;
                button.innerHTML = '<span aria-hidden="true">›</span>';
                button.setAttribute('aria-label', `Toggle ${title.querySelector('.courseindex-link')?.textContent.trim() || 'section'}`);
                if (panel.id) button.setAttribute('aria-controls', panel.id);
                // A fresh button carries neither Moodle listeners nor collapse data attributes.
                if (native) native.replaceWith(button);
                else title.prepend(button);
                panel.classList.add('lmc-index-panel');
                localDirectories.set(section, { panel, button });
                setDirectoryOpen(section, false);
                button.addEventListener('click', event => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    setDirectoryOpen(section, section.dataset.lmcOpen !== 'true');
                });
                for (const type of ['keydown', 'keyup']) button.addEventListener(type, event => {
                    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
                });
            }
            // Moodle versions place these either inside the index or in its drawer header.
            for (const control of document.querySelectorAll('#theme_boost-drawers-courseindex .drawerheader [data-action="expandallcourseindexsections"], #theme_boost-drawers-courseindex .drawerheader [data-action="collapseallcourseindexsections"]')) {
                const open = control.dataset.action === 'expandallcourseindexsections';
                const button = document.createElement('button');
                button.type = 'button';
                button.className = control.className;
                if (control.id) button.id = control.id;
                button.innerHTML = control.innerHTML;
                button.setAttribute('aria-label', control.getAttribute('aria-label') || control.textContent.trim());
                control.replaceWith(button);
                button.addEventListener('click', event => {
                    event.preventDefault(); event.stopImmediatePropagation();
                    document.querySelectorAll(`#courseindex ${sectionSelector}`).forEach(section => setDirectoryOpen(section, open));
                });
            }
        }
        let hoverTimer, scrollTimer;
        const branchLeaves = new Map();
        let hoverTitle = null;
        let scrolling = false;
        let hoverPaused = false;
        const drawerSelector = '#theme_boost-drawers-courseindex';
        function cancelHover() {
            clearTimeout(hoverTimer);
            hoverTitle = null;
        }
        function collapseLeftBranches() {
            if (scrolling) return;
            const anchor = pointer && document.elementFromPoint?.(pointer.x, pointer.y)
                ?.closest('.courseindex-section-title, [data-for="cm"]');
            let scroller = anchor?.parentElement;
            while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
            const top = anchor?.getBoundingClientRect().top;
            let changed = false;
            for (const [section, leave] of branchLeaves) {
                if (!leave.ready) continue;
                branchLeaves.delete(section);
                if (section.dataset.lmcOpen !== 'true') continue;
                setDirectoryOpen(section, false);
                changed = true;
            }
            if (!changed) return;
            // One bounded correction, never spacers or a resize/scroll feedback loop.
            if (scroller && anchor.isConnected && anchor.getClientRects().length) {
                scroller.scrollTop = Math.max(0, scroller.scrollTop + anchor.getBoundingClientRect().top - top);
            }
            hoverPaused = true;
            cancelHover();
        }
        function scheduleBranchLeave(section) {
            if (branchLeaves.has(section)) return;
            const leave = { ready: false, timer: null };
            branchLeaves.set(section, leave);
            leave.timer = setTimeout(() => {
                leave.ready = true;
                collapseLeftBranches();
            }, 300);
        }
        function pauseForScroll() {
            scrolling = true;
            hoverPaused = true;
            cancelHover();
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                scrolling = false;
                collapseLeftBranches();
            }, 150);
        }
        if (features.hoverExpansion) {
        document.addEventListener('scroll', event => {
            if (event.target.closest?.(drawerSelector)) pauseForScroll();
        }, { capture: true, passive: true });
        document.addEventListener('pointerover', event => {
            if (event.pointerType === 'touch' || (event.pointerType !== 'mouse' && !hoverCapable?.matches)) return;
            const inside = !!event.target.closest?.(drawerSelector);
            for (const [section, leave] of branchLeaves) {
                if (!section.contains(event.target)) continue;
                clearTimeout(leave.timer);
                branchLeaves.delete(section);
            }
            const moved = !pointer || pointer.x !== event.clientX || pointer.y !== event.clientY;
            pointer = { x: event.clientX, y: event.clientY };
            if (scrolling || (hoverPaused && !moved)) return;
            if (moved) hoverPaused = false;
            const title = event.target.closest?.('#courseindex .courseindex-section-title');
            if (title === hoverTitle) return;
            cancelHover();
            if (!title || !inside) return;
            hoverTitle = title;
            hoverTimer = setTimeout(() => {
                if (scrolling || hoverPaused || hoverTitle !== title || !title.isConnected) return;
                const active = title.closest(sectionSelector);
                setDirectoryOpen(active, true);
            }, 200);
        }, { passive: true });
        document.addEventListener('pointerout', event => {
            if (event.pointerType === 'touch' || (event.pointerType !== 'mouse' && !hoverCapable?.matches)) return;
            if (hoverTitle && !hoverTitle.contains(event.relatedTarget)) cancelHover();
            const leavesDrawer = event.target.closest?.(drawerSelector) && !event.relatedTarget?.closest?.(drawerSelector);
            if (!leavesDrawer && (scrolling || (hoverPaused && pointer?.x === event.clientX && pointer?.y === event.clientY))) return;
            for (const section of document.querySelectorAll(`#courseindex ${sectionSelector}[data-lmc-open="true"]`)) {
                // A root Week owns the leave timer for its entire nested tree.
                if (section.parentElement?.closest(sectionSelector)) continue;
                if ((leavesDrawer || section.contains(event.target)) && !section.contains(event.relatedTarget)) scheduleBranchLeave(section);
            }
            if (leavesDrawer) cancelHover();
        }, { passive: true });
        document.addEventListener('pointerdown', () => { cancelHover(); hoverPaused = false; }, true);
        }
        if (features.localSidebarState) document.addEventListener('keydown', event => {
            cancelHover();
            const section = event.target.closest?.(`#courseindex ${sectionSelector}`);
            if (!section || !localDirectories.has(section)) return;
            const state = localDirectories.get(section);
            if (event.key === 'Escape' || event.key === 'ArrowLeft') {
                event.preventDefault(); event.stopImmediatePropagation();
                setDirectoryOpen(section, false); state.button.focus();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault(); event.stopImmediatePropagation();
                setDirectoryOpen(section, true);
                state.panel.querySelector('button, a[href]')?.focus();
            }
        }, true);
        let pendingTarget = location.hash;
        let revealGeneration = 0;

        function sectionTitle(section) {
            return section.querySelector(':scope > .courseindex-section-title > a[data-for="section_title"]');
        }

        function resolveIndexLink(link) {
            let section = link.closest(sectionSelector);
            if (!section) return null;
            const nearest = section;
            let parent;
            while ((parent = section.parentElement?.closest(sectionSelector))) section = parent;
            const weekLink = sectionTitle(section);
            if (!weekLink) return null;
            let url;
            try { url = new URL(weekLink.href, location.href); } catch { return null; }
            if (url.origin === 'null' || url.origin !== location.origin || !/^\d+$/.test(section.dataset.id)) return null;
            if (url.pathname === '/course/view.php') {
                // A view id is a course id, never a section id. Only trust this course's numbered anchor.
                if (location.pathname !== '/course/view.php' ||
                    url.searchParams.get('id') !== new URL(location.href).searchParams.get('id') ||
                    !/^\d+$/.test(url.searchParams.get('id') || '') ||
                    !/^\d+$/.test(section.dataset.number) || url.hash !== `#section-${section.dataset.number}`) return null;
                url = new URL('/course/section.php', location.href);
                url.searchParams.set('id', section.dataset.id);
            } else if (url.pathname !== '/course/section.php' ||
                url.searchParams.get('id') !== section.dataset.id) return null;
            const cm = link.matches('[data-for="cm_name"]') ? link.closest('[data-for="cm"][data-id]') : null;
            const target = cm ? `module-${cm.dataset.id}` : `section-${nearest.dataset.number}`;
            if (!/^(module|section)-\d+$/.test(target)) return null;
            url.hash = target;
            return { url, target };
        }

        function markIndexTarget(target) {
            document.querySelectorAll('#courseindex .pageitem').forEach(row => row.classList.remove('pageitem'));
            document.querySelectorAll('#courseindex a[aria-current]').forEach(link => link.removeAttribute('aria-current'));
            for (const link of document.querySelectorAll('#courseindex a.courseindex-link')) {
                if (resolveIndexLink(link)?.target !== target) continue;
                const row = link.matches('[data-for="section_title"]') ?
                    link.closest('.courseindex-section-title') : link.closest('[data-for="cm"]');
                row?.classList.add('pageitem');
                link.setAttribute('aria-current', 'location');
            }
        }

        function revealTarget(targetId) {
            const target = document.getElementById(targetId);
            if (!target || !target.closest('#region-main')) return false;
            const generation = ++revealGeneration;
            // Open only the target group and its ancestors using Moodle's own togglers.
            const sections = [];
            let section = target.closest('.course-section');
            while (section) {
                sections.unshift(section);
                section = section.parentElement?.closest('.course-section');
            }
            if (features.weekOverview) for (const group of sections) {
                const toggler = document.getElementById(`collapsesectionid${group.dataset.id}`);
                if (toggler?.getAttribute('aria-expanded') === 'false') toggler.click();
            }
            const finish = () => {
                if (generation !== revealGeneration) return;
                target.scrollIntoView({ block: 'start', behavior: 'instant' });
                markIndexTarget(targetId);
            };
            finish();
            // Bootstrap collapse finishes asynchronously; scroll once layout has settled.
            setTimeout(finish, 400);
            return true;
        }

        function handleIndexClick(event) {
            if (event.type === 'auxclick' && event.button !== 1) return;
            const row = event.target.closest?.('#courseindex .courseindex-section-title, #courseindex .courseindex-item[data-for="cm"]');
            if (!row || row.matches('[data-for="cm"]:has(.delegated-section)')) return;
            const link = row.querySelector(':scope > a.courseindex-link[data-for="section_title"], :scope > a.courseindex-link[data-for="cm_name"]');
            if (!link) return;
            // Leave disclosure buttons and other real controls alone; only blank row space proxies the title.
            const control = event.target.closest('a, button, input, select, textarea, label, summary, [role="button"], [role="link"], [tabindex], [contenteditable]:not([contenteditable="false"])');
            if (control && control !== row && control !== link && row.contains(control)) return;
            const resolved = resolveIndexLink(link);
            if (!resolved) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                window.open(resolved.url.href, '_blank', 'noopener');
            } else if (resolved.url.pathname === location.pathname && resolved.url.search === location.search) {
                if (resolved.url.hash !== location.hash) {
                    // Native fragment navigation activates Moodle's :target highlight; hashchange reveals it.
                    location.replace(resolved.url.href);
                } else {
                    // Re-selecting the current fragment emits no hashchange, but must still scroll.
                    pendingTarget = resolved.url.hash;
                    refresh();
                }
            } else {
                location.assign(resolved.url.href);
            }
        }
        if (features.fullRowNavigation) {
            document.addEventListener('click', handleIndexClick, true);
            document.addEventListener('auxclick', handleIndexClick, true);
        }

        // Keep native nested scrollers usable without letting their edges scroll the page.
        if (features.scrollIsolation) document.addEventListener('wheel', event => {
            if (event.ctrlKey || event.metaKey || (!event.deltaY && !event.deltaX)) return;
            const origin = event.target instanceof Element ? event.target : event.target.parentElement;
            if (origin?.closest(drawerSelector)) {
                pauseForScroll();
                // Leave the browser's genuine drawer scroll path intact, including nested rows.
                return;
            }
            const horizontal = Math.abs(event.deltaX || 0) > Math.abs(event.deltaY || 0);
            const delta = horizontal ? event.deltaX : event.deltaY;
            for (let node = origin; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
                const style = getComputedStyle(node);
                const extent = horizontal ? node.scrollWidth : node.scrollHeight;
                const size = horizontal ? node.clientWidth : node.clientHeight;
                const position = horizontal ? node.scrollLeft : node.scrollTop;
                if (!/(auto|scroll)/.test(horizontal ? style.overflowX : style.overflowY) || extent <= size) continue;
                // Containment also prevents a large wheel delta from chaining after reaching an edge.
                node.style.overscrollBehavior = 'contain';
                const canScroll = delta < 0 ? position > 0 : position + size < extent - 1;
                if (!canScroll) event.preventDefault();
                return;
            }
            if (!origin?.closest('#region-main') || origin.closest('.dropdown-menu, [role="dialog"], .modal, .drawer')) {
                event.preventDefault();
            }
        }, { capture: true, passive: false });

        function fileName(response, title) {
            const disposition = response.headers.get('content-disposition') || '';
            const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
            const plain = disposition.match(/filename="([^"]+)"|filename=([^;]+)/i);
            let name = plain?.[1] || plain?.[2] || title || 'download';
            if (encoded) {
                try { name = decodeURIComponent(encoded[1]); } catch { /* Use the plain filename. */ }
            }
            return name.trim().replace(/[\\/\x00-\x1f\x7f<>:"|?*]/g, '_').slice(0, 180) || 'download';
        }

        async function downloadFile(link, title, status) {
            status.textContent = 'Preparing download…';
            try {
                // Only the existing resource URL is requested, and only after an explicit click.
                const response = await fetch(link.href);
                const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
                const fileTypes = /^(application\/(pdf|octet-stream|zip|x-zip-compressed|x-python|rtf|msword|vnd\.ms-excel|vnd\.ms-powerpoint|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation))|text\/(plain|x-python|csv))$/;
                if (!response.ok || new URL(response.url).origin !== location.origin || !fileTypes.test(mime)) {
                    throw new Error('Not a downloadable file');
                }
                const blob = await response.blob();
                const prefix = (await blob.slice(0, 512).text()).trimStart();
                if (/^(?:<!doctype\s+html|<html\b)/i.test(prefix)) throw new Error('HTML response');
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.download = fileName(response, title);
                document.body.append(anchor);
                anchor.click();
                anchor.remove();
                setTimeout(() => URL.revokeObjectURL(url), 60000);
                status.textContent = 'Download requested.';
            } catch {
                status.textContent = 'Download unavailable. Use the original file title to open Moodle’s file options.';
            }
        }

        function addDownloads() {
            document.querySelectorAll('#region-main .activity.modtype_resource .activityname').forEach(name => {
                if (name.querySelector('.lmc-download')) return;
                const original = name.querySelector('a.aalink');
                if (!original) return;
                let url;
                try { url = new URL(original.href, location.href); } catch { return; }
                if (url.origin !== location.origin || url.pathname !== '/mod/resource/view.php') return;
                // Video resources are not file-download controls, even when Moodle uses mod_resource.
                if (/\.(?:mp4|webm|mov|m4v|avi|mkv)(?:\s|$)/i.test(original.textContent) ||
                    name.closest('.activity').querySelector('img[src*="/video"], [data-mimetype^="video/"]')) return;
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'lmc-download btn btn-link p-0';
                button.setAttribute('aria-label', `Download file: ${original.textContent.trim()}`);
                button.title = 'Download file';
                button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';
                const status = document.createElement('span');
                status.className = 'lmc-download-status';
                status.setAttribute('role', 'status');
                button.addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    button.disabled = true;
                    await downloadFile(original, original.textContent.trim(), status);
                    button.disabled = false;
                });
                name.append(button, status);
            });
        }

        const guideResize = features.treeGuides && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateGuideGeometry) : null;
        if (features.treeGuides) window.addEventListener('resize', updateGuideGeometry);
        const observedGuideRows = new WeakSet();
        function updateGuideGeometry() {
            for (const row of document.querySelectorAll('#courseindex [data-for="cmlist"] > [data-for="cm"]')) {
                const title = row.querySelector(':scope > .delegated-section > .courseindex-section-title') || row;
                const arrow = row.parentElement.closest('.courseindex-section')?.querySelector(':scope > .courseindex-section-title > .courseindex-chevron');
                const rect = row.getBoundingClientRect?.();
                const titleRect = title.getBoundingClientRect?.();
                const arrowRect = arrow?.getBoundingClientRect?.();
                if (rect?.height && titleRect && arrowRect) {
                    // Center the two-pixel rail itself, not just its leading edge, on the arrow.
                    let zoom = 1;
                    for (let node = row; node; node = node.parentElement) zoom *= Number(getComputedStyle(node).zoom) || 1;
                    const railWidth = parseFloat(getComputedStyle(row, '::before').borderInlineStartWidth) || 2;
                    row.style.setProperty('--lmc-guide-x', `${(arrowRect.left + arrowRect.width / 2 - rect.left) / zoom - railWidth / 2}px`);
                    const nextRect = row.nextElementSibling?.getBoundingClientRect?.();
                    row.style.setProperty('--lmc-guide-tail', `${Math.max(1, ((nextRect?.top ?? rect.bottom) - rect.bottom) / zoom + 1)}px`);
                    row.style.setProperty('--lmc-branch-y', `${(titleRect.top + titleRect.height / 2 - rect.top) / zoom}px`);
                }
                if (guideResize && !observedGuideRows.has(row)) {
                    observedGuideRows.add(row);
                    guideResize.observe(row);
                }
            }
        }

        function refresh() {
            prepareIndex();
            // Reuse authentic ancestor URLs for context-menu and modified-click navigation too.
            if (features.fullRowNavigation || features.weekOverview) for (const link of document.querySelectorAll('#courseindex a.courseindex-link')) {
                if (!link.matches('[data-for="section_title"], [data-for="cm_name"]')) continue;
                const resolved = resolveIndexLink(link);
                if (resolved) link.href = resolved.url.href;
            }
            if (features.quickDownload) addDownloads();
            if (features.treeGuides) updateGuideGeometry();
            if (features.weekOverview && /^#(?:module|section)-\d+$/.test(pendingTarget) && revealTarget(pendingTarget.slice(1))) {
                pendingTarget = '';
            }
        }
        let refreshQueued = false;
        new MutationObserver(() => {
            if (refreshQueued) return;
            refreshQueued = true;
            queueMicrotask(() => { refreshQueued = false; refresh(); });
        }).observe(document.body, { childList: true, subtree: true });
        window.addEventListener('hashchange', () => { pendingTarget = location.hash; refresh(); });
        refresh();
    }

    if (!features.myCourses || !['/my', '/my/', '/my/index.php', '/my/courses.php'].includes(location.pathname)) return;

    GM_addStyle(`        /* Hide decorative card images. */
        .card-img-top {
            display: none !important;
        }

        /* Base card interaction. */
        .card.course-card {
            cursor: pointer !important;
            transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
            position: relative !important;
            overflow: visible !important;
            will-change: transform, box-shadow;
        }

        /* Keep a safe hover bridge below the card. */
        .card.course-card:hover::after {
            content: '';
            position: absolute;
            left: 0; right: 0; bottom: -12px;
            height: 12px;
            background: transparent;
        }

        .card.course-card:hover {
            transform: translateY(-6px) !important;
            box-shadow: 0 12px 24px rgba(0,0,0,0.12) !important;
            z-index: 50 !important;
        }

        .card.course-card:active {
            transform: translateY(-6px) scale(0.97) !important;
            transition: transform 0.1s ease-out !important;
        }

        /* Hover action panel. */
        .custom-popup-footer {
            position: absolute;
            bottom: 0; left: 0; width: 100%;
            background: rgba(255, 255, 255, 0.95) !important;
            backdrop-filter: blur(8px);
            border-top: 1px solid rgba(0,0,0,0.05);
            border-radius: 0 0 8px 8px;
            padding: 8px 12px !important;
            box-sizing: border-box;
            z-index: 100;

            opacity: 0;
            visibility: hidden;
            transform: translateY(8px) scale(0.95);
            transform-origin: bottom center;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .card.course-card:hover .custom-popup-footer {
            opacity: 1;
            visibility: visible;
            transform: translateY(0) scale(1);
        }

        .custom-popup-footer .card-footer {
            background: transparent !important;
            padding: 0 !important;
        }

        /* Course link typography. */
        .card.course-card a.coursename,
        .card.course-card a.coursename:hover,
        .card.course-card a.coursename:focus {
            text-decoration: none !important;
            color: inherit !important; 
        }

        /* Prominent course code, for example SOE203. */
        .custom-course-code {
            font-size: 30px !important;
            font-weight: 800 !important;
            color: #1a2b3c !important;
            display: block;
            margin-bottom: 6px !important;
            letter-spacing: 0.5px;
            line-height: 1.1;
            word-break: break-word;
        }

        /* Course subtitle. */
        .custom-small-text {
            font-size: 14px !important;
            color: #666 !important;
            line-height: 1.4 !important;
            white-space: normal !important;
            display: block;
            margin-bottom: 12px;
        }
    `);

    /**
     * Parse structured XJTLU / Moodle course titles.
     */
    function parseCourseInfo(rawTitle) {
        const title = (rawTitle || '').trim();
        
        // Match a leading code with 3–4 letters and 3–4 digits.
        const leadingCodeMatch = title.match(/^([A-Za-z]{3,4}\s?[0-9]{3,4})\s*[-_:]\s*(.*)$/);
        if (!leadingCodeMatch) {
            return {
                isCourse: false,
                courseCode: null,
                courseName: title
            };
        }

        const courseCode = leadingCodeMatch[1].replace(/\s+/g, '').toUpperCase();
        let rest = leadingCodeMatch[2].trim();

        // Strip year and semester segments without removing course-name initials.
        while (true) {
            const metaSegment = rest.match(/^(?:(?:20\d{2}-20\d{2}|\d{4}|\d{2})|S[1-3]|SEM[1-3]|Semester\s*[1-3])\s*[-_:]\s*(.*)$/i);
            if (metaSegment) {
                rest = metaSegment[1].trim();
            } else {
                break;
            }
        }

        return {
            isCourse: true,
            courseCode: courseCode,
            courseName: rest || title
        };
    }

    /**
     * Sort course codes first, retaining original order for other cards.
     */
    function sortCards() {
        const decks = document.querySelectorAll('[data-region="card-deck"], .card-grid');
        decks.forEach(deck => {
            const colElements = Array.from(deck.children).filter(child => child.querySelector('.card.course-card'));
            if (colElements.length === 0) return;

            colElements.forEach((col, idx) => {
                if (!col.hasAttribute('data-original-index')) {
                    col.setAttribute('data-original-index', idx);
                }
            });

            colElements.sort((a, b) => {
                const titleA = a.querySelector('a.coursename .multiline')?.getAttribute('title') || a.querySelector('a.coursename')?.innerText || '';
                const titleB = b.querySelector('a.coursename .multiline')?.getAttribute('title') || b.querySelector('a.coursename')?.innerText || '';

                const infoA = parseCourseInfo(titleA);
                const infoB = parseCourseInfo(titleB);

                // Both have course codes: sort ascending.
                if (infoA.isCourse && infoB.isCourse) {
                    return infoA.courseCode.localeCompare(infoB.courseCode);
                }
                // Put coded courses ahead of other items.
                if (infoA.isCourse && !infoB.isCourse) return -1;
                if (!infoA.isCourse && infoB.isCourse) return 1;

                // Preserve relative order for items without codes.
                const idxA = parseInt(a.getAttribute('data-original-index') || '0', 10);
                const idxB = parseInt(b.getAttribute('data-original-index') || '0', 10);
                return idxA - idxB;
            });

            colElements.forEach(col => deck.appendChild(col));
        });
    }

    /**
     * Enhance card presentation and interaction.
     */
    function optimizeCards() {
        const cards = document.querySelectorAll('.card.course-card:not([data-optimized="true"])');
        if (cards.length === 0) return;

        cards.forEach(card => {
            const link = card.querySelector('a.coursename');
            if (!link) return;

            const url = link.href;
            const titleSpan = link.querySelector('.multiline');

            let fullText = "";
            if (titleSpan) {
                fullText = titleSpan.getAttribute('title') || titleSpan.innerText.trim();
            } else {
                fullText = link.innerText.trim();
            }

            const info = parseCourseInfo(fullText);

            if (info.isCourse) {
                if (!card.querySelector('.custom-course-code')) {
                    const codeDiv = document.createElement('div');
                    codeDiv.className = 'custom-course-code';
                    codeDiv.innerText = info.courseCode;

                    if (titleSpan) {
                        titleSpan.innerText = info.courseName;
                        titleSpan.classList.add('custom-small-text');
                        
                        const textContainer = card.querySelector('.text-truncate');
                        if (textContainer) textContainer.classList.remove('text-truncate');

                        titleSpan.parentNode.insertBefore(codeDiv, titleSpan);
                    } else {
                        link.insertBefore(codeDiv, link.firstChild);
                    }
                }
            } else {
                if (titleSpan) {
                    titleSpan.innerText = info.courseName;
                    titleSpan.classList.add('custom-small-text');
                    const textContainer = card.querySelector('.text-truncate');
                    if (textContainer) textContainer.classList.remove('text-truncate');
                }
            }

            card.title = fullText;

            // Move the existing footer into the hover action panel.
            const footerContainer = card.querySelector('.d-flex.align-items-start:has(.card-footer)') || card.querySelector('.card-footer');
            if (footerContainer) {
                footerContainer.classList.add('custom-popup-footer');
            }

            // Navigate when blank card space is clicked.
            card.addEventListener('click', function(e) {
                if (e.target.closest('.custom-popup-footer') ||
                    e.target.closest('[data-region="favourite-icon"]')) {
                    return;
                }
                window.location.href = url;
            });

            card.setAttribute('data-optimized', 'true');
        });

        // Apply the custom order.
        sortCards();
    }

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            optimizeCards();
        }, 150);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(optimizeCards, 200);

})();
