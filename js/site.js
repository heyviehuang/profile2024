```javascript
(function ($) {
    "use strict";

    const SCRIPT_URL = document.currentScript && document.currentScript.src
        ? new URL(document.currentScript.src, window.location.href)
        : new URL("js/site.js", window.location.href);
    const SITE_ROOT_URL = new URL("../", SCRIPT_URL);

    function resolveAssetPath(path) {
        if (!path || typeof path !== "string") {
            return "";
        }

        if (/^(?:https?:)?\/\//i.test(path) || /^data:/i.test(path)) {
            return path;
        }

        return new URL(path.replace(/^\/+/, ""), SITE_ROOT_URL).href;
    }

    const site = {
        init() {
            this.cacheDom();
            this.initRouteLoader();
            this.initHeroVideo();
            this.bindScrollTopLinks();
            this.bindBackToTop();
            this.bindPageTransitions();
            this.initScrollEffects();
            this.initInfiniteSlide();
            this.initMasonry();
            this.initTabs();
            this.initLightboxes();
            this.initDynamicBackgroundBlur();
            this.initIndexCursor();
        },

        cacheDom() {
            this.$window = $(window);
            this.$body = $("body");
            this.$menu = $("#menu");
            this.$backToTop = $(".btnTop");
        },

        initHeroVideo() {
            const video = document.getElementById("myVideo");
            const section = document.getElementById("section1");

            if (!video || !section) {
                return;
            }

            // TEMP: Mobile hero video diagnostics. Remove after troubleshooting.
            const isMobileView = window.matchMedia &&
                (window.matchMedia("(max-width: 768px)").matches ||
                    window.matchMedia("(pointer: coarse)").matches);

            let debugPanel = null;

            const logVideo = function (message) {
                if (!debugPanel) {
                    return;
                }

                const timestamp = new Date().toLocaleTimeString();
                debugPanel.textContent += "[" + timestamp + "] " + message + "\n";
                debugPanel.scrollTop = debugPanel.scrollHeight;
            };

            if (isMobileView) {
                debugPanel = document.createElement("pre");
                debugPanel.id = "hero-video-debug";
                debugPanel.style.cssText = [
                    "position:fixed",
                    "z-index:999999",
                    "left:10px",
                    "right:10px",
                    "bottom:10px",
                    "max-height:40vh",
                    "overflow:auto",
                    "margin:0",
                    "padding:12px",
                    "border-radius:8px",
                    "background:rgba(0,0,0,.88)",
                    "color:#00ff90",
                    "font:11px/1.5 monospace",
                    "white-space:pre-wrap",
                    "overflow-wrap:anywhere",
                    "pointer-events:none"
                ].join(";");

                document.body.appendChild(debugPanel);

                logVideo("Hero video diagnostic started");
                logVideo("src: " + (video.currentSrc || video.src || "(empty)"));
                logVideo("muted: " + video.muted);
                logVideo("playsInline: " + video.playsInline);
                logVideo("readyState: " + video.readyState);
                logVideo("networkState: " + video.networkState);
            }

            const showPoster = function () {
                section.classList.remove("is-video-playing");
            };
            const showVideo = function () {
                section.classList.add("is-video-playing");
            };

            video.muted = true;
            video.defaultMuted = true;
            video.playsInline = true;

            const logMediaState = function (eventName) {
                logVideo(
                    eventName +
                    " | readyState: " + video.readyState +
                    " | networkState: " + video.networkState +
                    " | paused: " + video.paused +
                    " | currentTime: " + video.currentTime.toFixed(2)
                );

                if (video.error) {
                    logVideo(
                        "MediaError code: " + video.error.code +
                        " | message: " + (video.error.message || "(no message)")
                    );
                }
            };

            [
                "loadstart",
                "loadedmetadata",
                "loadeddata",
                "canplay",
                "playing",
                "pause",
                "waiting",
                "stalled",
                "suspend",
                "emptied",
                "abort",
                "ended",
                "error"
            ].forEach(function (eventName) {
                video.addEventListener(eventName, function () {
                    logMediaState(eventName);
                });
            });

            const playVideo = function () {
                logMediaState("play() requested");

                try {
                    const playRequest = video.play();

                    if (playRequest && typeof playRequest.then === "function") {
                        playRequest.then(function () {
                            logVideo("play() promise: resolved");
                        }).catch(function (error) {
                            logVideo(
                                "play() promise: REJECTED" +
                                " | name: " + (error && error.name ? error.name : "unknown") +
                                " | message: " + (error && error.message ? error.message : String(error))
                            );
                            showPoster();
                        });
                    }
                } catch (error) {
                    logVideo(
                        "play() threw an error" +
                        " | name: " + (error && error.name ? error.name : "unknown") +
                        " | message: " + (error && error.message ? error.message : String(error))
                    );
                    showPoster();
                }
            };

            video.addEventListener("playing", showVideo);
            video.addEventListener("pause", showPoster);
            video.addEventListener("error", showPoster);
            video.addEventListener("canplay", playVideo, { once: true });
            document.addEventListener("heroVideo:ready", playVideo);
            playVideo();
        },

        initRouteLoader() {
            if ($(".route-loader").length) {
                return;
            }

            const loaderHtml = [
                '<div class="route-loader" aria-hidden="true">',
                '<div class="route-loader__inner">',
                '<div class="route-loader__mark">',
                '<img class="route-loader__logo" src="' + resolveAssetPath("img/logo.svg") + '" alt="Sally Huang logo">',
                '<span class="route-loader__spinner"></span>',
                "</div>",
                '<p class="route-loader__text" aria-hidden="true">LOADING<span class="route-loader__dots"><span class="route-loader__dot">.</span><span class="route-loader__dot">.</span><span class="route-loader__dot">.</span></span></p>',
                "</div>",
                "</div>"
            ].join("");

            this.$body.append(loaderHtml);

            if (this.shouldShowInitialLoader()) {
                this.$body.addClass("is-link-loading is-initial-loading");
            }
        },

        shouldShowInitialLoader() {
            return this.$body.hasClass("is-initial-loading") || this.$body.hasClass("index");
        },

        waitForInitialMedia() {
            if (!this.$body.hasClass("index")) {
                return $.Deferred().resolve().promise();
            }

            const deferred = $.Deferred();
            const video = document.getElementById("myVideo");

            if (!video) {
                deferred.resolve();
                return deferred.promise();
            }

            const settle = function () {
                if (deferred.state() !== "resolved") {
                    deferred.resolve();
                }
            };

            if (video.readyState >= 3) {
                settle();
                return deferred.promise();
            }

            video.addEventListener("loadeddata", settle, { once: true });
            video.addEventListener("canplay", settle, { once: true });
            video.addEventListener("error", settle, { once: true });
            window.setTimeout(settle, 2200);

            return deferred.promise();
        },

        showRouteLoader() {
            this.$body.addClass("is-link-loading");
        },

        hideRouteLoader() {
            this.$body.removeClass("is-link-loading");
        },

        isPageTransitionTarget(url) {
            if (!url || typeof url !== "string") {
                return false;
            }

            if (
                url.indexOf("mailto:") === 0 ||
                url.indexOf("tel:") === 0 ||
                url.indexOf("javascript:") === 0
            ) {
                return false;
            }

            const targetUrl = new URL(url, window.location.href);

            if (targetUrl.origin !== window.location.origin) {
                return false;
            }

            const isSamePageHashOnly =
                targetUrl.pathname === window.location.pathname &&
                targetUrl.search === window.location.search &&
                targetUrl.hash;

            return !isSamePageHashOnly;
        },

        bindPageTransitions() {
            const self = this;
            const finishInitialLoader = function () {
                if (!self.$body.hasClass("is-initial-loading")) {
                    return;
                }

                self.$body.removeClass("is-initial-loading");
                self.hideRouteLoader();
            };
            const scheduleInitialLoaderFallback = function () {
                window.setTimeout(finishInitialLoader, 2500);
            };

            const startPageTransition = function (url) {
                self.showRouteLoader();
                window.requestAnimationFrame(function () {
                    window.requestAnimationFrame(function () {
                        window.setTimeout(function () {
                            window.location.href = url;
                        }, 220);
                    });
                });
            };

            window.showRouteLoader = function () {
                self.showRouteLoader();
            };

            window.hideRouteLoader = function () {
                self.hideRouteLoader();
            };

            $(document).on("click", 'a[href]', function (event) {
                if (
                    event.isDefaultPrevented() ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    event.which === 2
                ) {
                    return;
                }

                const href = $(this).attr("href");
                const target = $(this).attr("target");

                if (target === "_blank" || !self.isPageTransitionTarget(href)) {
                    return;
                }

                event.preventDefault();
                startPageTransition(href);
            });

            window.navigateWithLoader = function (url) {
                if (!self.isPageTransitionTarget(url)) {
                    window.location.href = url;
                    return;
                }

                startPageTransition(url);
            };

            $(window).on("pageshow", function () {
                if (self.$body.hasClass("is-initial-loading")) {
                    return;
                }

                self.hideRouteLoader();
            });

            $(window).on("load", function () {
                if (!self.$body.hasClass("is-initial-loading")) {
                    return;
                }

                self.waitForInitialMedia().always(function () {
                    window.setTimeout(finishInitialLoader, 220);
                });
            });

            document.addEventListener("DOMContentLoaded", function () {
                window.setTimeout(finishInitialLoader, 300);
            });

            scheduleInitialLoaderFallback();
        },

        bindScrollTopLinks() {
            $(".scrollTop").on("click", function (event) {
                event.preventDefault();

                const targetSelector = $(this).attr("href");
                const $target = $(targetSelector);

                if (!$target.length) {
                    return;
                }

                $("html,body").animate({
                    scrollTop: $target.offset().top
                }, 700);
            });
        },

        bindBackToTop() {
            this.$backToTop.on("click", function (event) {
                event.preventDefault();

                $("html,body").animate({
                    scrollTop: 0
                }, 700);
            });
        },

        getButtonTriggerHeight() {
            if (this.$body.hasClass("aboutMe")) {
                return 300;
            }

            if (this.$body.hasClass("otherVisualCreations") || this.$body.hasClass("webCreations")) {
                return 800;
            }

            return 1200;
        },

        initScrollEffects() {
            const triggerHeight = this.getButtonTriggerHeight();

            const updateScrollState = () => {
                const scrollTop = this.$window.scrollTop();
                const viewportHeight = this.$window.height();
                const revealThreshold = viewportHeight * 0.88;

                const isElementReadyToReveal = function ($element) {
                    const element = $element.get(0);
                    if (!element) {
                        return false;
                    }

                    const rect = element.getBoundingClientRect();
                    return rect.top <= revealThreshold;
                };

                const applyBlurReveal = function ($element) {
                    if ($element.attr("data-blur-revealed") === "true") {
                        return;
                    }

                    $element.attr("data-blur-revealed", "true");

                    $element.find(".char01").css({
                        "animation-name": "blurInAnim",
                        "animation-duration": "1.6s",
                        "animation-delay": "0s",
                        "animation-fill-mode": "forwards"
                    });
                    $element.find(".char02").css({
                        "animation-name": "blurInAnim",
                        "animation-duration": "1.6s",
                        "animation-delay": "0.16s",
                        "animation-fill-mode": "forwards"
                    });
                    $element.find(".char03").css({
                        "animation-name": "blurInAnim",
                        "animation-duration": "1.6s",
                        "animation-delay": "0.32s",
                        "animation-fill-mode": "forwards"
                    });
                };

                if (scrollTop > triggerHeight) {
                    this.$backToTop.fadeIn();
                } else {
                    this.$backToTop.fadeOut();
                }

                $(".animT,.animR,.animB,.animL,.animM").each(function () {
                    const $element = $(this);
                    if ($element.attr("data-reveal-manual") === "true") {
                        return;
                    }

                    if (isElementReadyToReveal($element)) {
                        $element.addClass("fadeIn");
                    }
                });

                $(".blurIncontainer").each(function () {
                    const $element = $(this);
                    if ($element.attr("data-reveal-manual") === "true") {
                        return;
                    }

                    if (!isElementReadyToReveal($element)) {
                        return;
                    }

                    applyBlurReveal($element);
                });
            };

            this.$window.on("scroll", updateScrollState);
            this.$menu.show();
            updateScrollState();

            document.addEventListener("portfolio:content-ready", function () {
                updateScrollState();
            });
        },

        initInfiniteSlide() {
            if (!$.fn.infiniteslide) {
                return;
            }

            $(".infiniteslide").each(function () {
                const $element = $(this);
                $element.infiniteslide({
                    speed: 100,
                    direction: $element.data("direction"),
                    pauseonhover: false,
                    responsive: false,
                    clone: $element.data("clone")
                });
            });
        },

        initMasonry() {
            if (!$.fn.masonry || !$(".grid").length) {
                return;
            }

            $(".grid").masonry({
                itemSelector: ".grid-item",
                columnWidth: 320
            });
        },

        initTabs() {
            if (!$("#tab1, #tab2").length || !$(".tab-btn").length) {
                return;
            }

            $("#tab1").show();
            $("#tab2").hide();

            $(".tab-btn").on("click", function () {
                const tabId = $(this).attr("id");

                if (tabId === "btn-tab1") {
                    $("#tab1").show();
                    $("#tab2").hide();
                } else if (tabId === "btn-tab2") {
                    $("#tab1").hide();
                    $("#tab2").show();
                }

                $(".tab-btn").removeClass("tab--active");
                $(this).addClass("tab--active");
            });
        },

        initLightboxes() {
            if (!$.fn.magnificPopup) {
                return;
            }

            $(".closing__link--image").magnificPopup({
                type: "image",
                closeBtnInside: false,
                mainClass: "mfp-fade",
                removalDelay: 180
            });
        },

        initDynamicBackgroundBlur() {
            const sections = document.querySelectorAll(".dynamicBG-container");
            if (!sections.length) {
                return;
            }

            const updateBlurState = () => {
                sections.forEach(function (section) {
                    const rect = section.getBoundingClientRect();
                    const inView = rect.top >= 0 && rect.bottom <= window.innerHeight;
                    section.classList.toggle("blur", inView);
                });

                if (window.scrollY <= 0) {
                    sections.forEach(function (section) {
                        section.classList.remove("blur");
                    });
                }
            };

            window.addEventListener("scroll", updateBlurState, { passive: true });
            updateBlurState();
        },

        initIndexCursor() {
            const isIndex = document.body.classList.contains("index");
            const isCoarsePointer = window.matchMedia &&
                window.matchMedia("(pointer: coarse)").matches;

            if (!isIndex || isCoarsePointer) {
                return;
            }

            const cursor = document.createElement("div");
            cursor.className = "cursor-orbit is-light";
            cursor.innerHTML = '<span class="cursor-orbit__dot"></span>';
            document.body.appendChild(cursor);
            document.body.classList.add("cursor-ready");

            const setLight = () => {
                cursor.classList.add("is-light");
                cursor.classList.remove("is-dark");
            };

            const setDark = () => {
                cursor.classList.add("is-dark");
                cursor.classList.remove("is-light");
            };

            const setCursorTone = (element) => {
                if (!element) {
                    setLight();
                    return;
                }

                const section = element.closest(".section");
                if (!section) {
                    setLight();
                    return;
                }

                const sectionId = section.getAttribute("id");
                if (sectionId === "section2" || sectionId === "section5") {
                    setDark();
                    return;
                }

                setLight();
            };

            const updateCursorPosition = function (event) {
                cursor.classList.add("is-active");
                cursor.style.left = event.clientX + "px";
                cursor.style.top = event.clientY + "px";
                setCursorTone(document.elementFromPoint(event.clientX, event.clientY));
            };

            window.addEventListener("pointermove", updateCursorPosition, { passive: true });
            window.addEventListener("mousemove", updateCursorPosition, { passive: true });

            window.addEventListener("mouseleave", function () {
                cursor.classList.remove("is-active");
            });
        }
    };

    $(function () {
        if (window.AOS) {
            window.AOS.init();
        }
        site.init();
    });
}(jQuery));
```