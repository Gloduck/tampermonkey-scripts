// ==UserScript==
// @name         Vikacg增强脚本
// @namespace    vikacg_enhancement
// @version      1.1
// @description  Vikacg添加一些增强功能
// @author       Gloduck
// @license      MIT
// @run-at       document-body
// @match        *://www.vikacg.com/*
// @require      https://cdn.bootcdn.net/ajax/libs/crypto-js/4.2.0/crypto-js.min.js
// ==/UserScript==

(function () {
    'use strict';

    // ====================== 全局配置（固定不变） ======================
    const CONFIG = {
        aesKey: '7R75R3JZE2PZUTHH',
        aesIv: 'XWO76NCVZM2X1UCU'
    };

    /**
     * AES解密 e 参数
     * 加密核心：原始URL → H.encrypt → encodeURIComponent → e参数
     * 解密核心：e参数 → decodeURIComponent → H.decrypt → 原始URL
     */
    function decryptE(eParam) {
        try {
            const key = CryptoJS.enc.Utf8.parse(CONFIG.aesKey);
            const iv = CryptoJS.enc.Utf8.parse(CONFIG.aesIv);
            const decoded = decodeURIComponent(eParam);
            const hexParsed = CryptoJS.enc.Hex.parse(decoded);
            const base64Str = CryptoJS.enc.Base64.stringify(hexParsed);
            return CryptoJS.AES.decrypt(base64Str, key, {
                iv: iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            }).toString(CryptoJS.enc.Utf8);
        } catch (err) {
            console.error('解密失败：', err);
            return null;
        }
    }

    function getParam(key) {
        return new URLSearchParams(window.location.search).get(key);
    }

    function autoRedirectExternalLink() {
        if (!window.location.pathname.includes('/external')) return;
        const eParam = getParam('e');
        if (!eParam) {
            return;
        }
        const realUrl = decryptE(eParam);
        if (realUrl) {
            window.location.href = realUrl;
        }
    }

    function removeAdblockNotification() {
        const titles = new Set(['广告拦截器已启用', '廣告攔截器已啟用', 'AdBlockerEnabled']);

        const clearPopup = () => {
            document.querySelectorAll('.arco-notification, .arco-modal').forEach(popup => {
                const title = popup.querySelector('.arco-notification-title, .arco-modal-title');
                // 网站会在通知文案中插入零宽空格。
                const text = title?.textContent.replace(/[\s\u200b-\u200d\ufeff]/g, '');
                if (!titles.has(text) || popup.getClientRects().length === 0) return;

                // 通过组件的关闭按钮更新状态，避免直接删除触发备用弹窗或残留遮罩。
                popup.querySelector('.arco-notification-close-btn, .arco-modal-close-btn')?.click();
            });
        };

        clearPopup();
        const observer = new MutationObserver(clearPopup);
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden']
        });
    }

    function removeInitNotification() {
        const scriptStartTime = Date.now();
        const initSeconds = 10 * 1000;

        const clearPopup = () => {
            const currentTime = Date.now();
            if (currentTime - scriptStartTime <= initSeconds) {
                const popup = document.querySelector('.arco-overlay-notification');
                if (popup) {
                    popup.remove();
                }
            }
        };

        clearPopup();

        const observer = new MutationObserver(() => clearPopup());
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        setTimeout(() => observer.disconnect(), initSeconds);
    }

    function removeAppBottomBar() {
        const appBar = document.querySelector('.tablet\\:hidden');
        if (appBar) {
            appBar.remove();
        }

        const observer = new MutationObserver(() => {
            const bar = document.querySelector('.tablet\\:hidden');
            if (bar) bar.remove();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    removeAdblockNotification();
    removeInitNotification();
    removeAppBottomBar();
    autoRedirectExternalLink();
})();
