// ==UserScript==
// @name         Learningmall 课程卡片优化
// @namespace    http://tampermonkey.net/
// @version      5.5
// @description  去除彩图，精准提取课程代码并置顶排序，悬浮菜单，消除下划线，保留原结构安全插入，现代UI动画
// @match        *://core.xjtlu.edu.cn/*
// @grant        GM_addStyle
// ==/UserScript==

(function() {
    'use strict';

    if (location.pathname === '/course/section.php') {
        GM_addStyle(`
            #theme_boost-drawers-courseindex .drawercontent {
                overscroll-behavior-y: contain !important;
            }
        `);
        return;
    }

    if (location.pathname !== '/my/courses.php') return;

    GM_addStyle(`        /* 隐藏顶部的无用 SVG/图片容器 */
        .card-img-top {
            display: none !important;
        }

        /* 整卡基础交互 */
        .card.course-card {
            cursor: pointer !important;
            transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
            position: relative !important;
            overflow: visible !important;
            will-change: transform, box-shadow;
        }

        /* 解决悬浮抖动安全区 */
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

        /* 弹出层核心样式 */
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

        /* 字体与文本优化 */
        .card.course-card a.coursename,
        .card.course-card a.coursename:hover,
        .card.course-card a.coursename:focus {
            text-decoration: none !important;
            color: inherit !important; 
        }

        /* 醒目大字课程代码样式 (如 SOE203) */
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

        /* 课程副标题样式 */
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
     * 基于 XJTLU / Moodle 规范的结构化课程解析器
     */
    function parseCourseInfo(rawTitle) {
        const title = (rawTitle || '').trim();
        
        // 核心特征：以 3-4 位字母 + 3-4 位数字开头 (如 SOE203, MTH013, CPT105)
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

        // 结构化逐段剥离学年和学期元数据（不误伤课程名首字母）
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
     * 卡片排序：课程代码升序置顶，非标准课程项排在最后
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

                // 1. 都有课程代码：按课程代码升序排序
                if (infoA.isCourse && infoB.isCourse) {
                    return infoA.courseCode.localeCompare(infoB.courseCode);
                }
                // 2. 有代码的排在无代码的前面
                if (infoA.isCourse && !infoB.isCourse) return -1;
                if (!infoA.isCourse && infoB.isCourse) return 1;

                // 3. 都没有代码的按原有相对顺序排序
                const idxA = parseInt(a.getAttribute('data-original-index') || '0', 10);
                const idxB = parseInt(b.getAttribute('data-original-index') || '0', 10);
                return idxA - idxB;
            });

            colElements.forEach(col => deck.appendChild(col));
        });
    }

    /**
     * 优化卡片视图与交互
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

            // 处理底部悬浮操作按钮
            const footerContainer = card.querySelector('.d-flex.align-items-start:has(.card-footer)') || card.querySelector('.card-footer');
            if (footerContainer) {
                footerContainer.classList.add('custom-popup-footer');
            }

            // 点击卡片直接跳转
            card.addEventListener('click', function(e) {
                if (e.target.closest('.custom-popup-footer') ||
                    e.target.closest('[data-region="favourite-icon"]')) {
                    return;
                }
                window.location.href = url;
            });

            card.setAttribute('data-optimized', 'true');
        });

        // 应用自定义排序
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
