$(function () {
    // Subtle navbar elevation once the user scrolls past the top of the page.
    var navbar = document.querySelector('.navbar');
    if (navbar) {
        var syncNavbarShadow = function () {
            navbar.classList.toggle('is-scrolled', window.scrollY > 8);
        };
        window.addEventListener('scroll', syncNavbarShadow, { passive: true });
        syncNavbarShadow();
    }

    // Collapse the mobile menu after navigating to an in-page section.
    $('.navbar-nav .nav-link').on('click', function () {
        var menu = $('.navbar-collapse');
        if (menu.hasClass('collapsing') && $('.navbar-toggler').attr('aria-expanded') === 'true') {
            menu.one('shown.bs.collapse', function () {
                $(this).collapse('hide');
            });
        } else {
            menu.collapse('hide');
        }
    });

    // Keep the homepage navigation in sync with the section being read.
    var homePath = new URL(document.querySelector('.navbar-brand').href).pathname;
    if (window.location.pathname.replace(/index\.html$/, '') === homePath) {
        var links = Array.prototype.slice.call(document.querySelectorAll('.navbar-nav .nav-link'));
        var sections = links.map(function (link) {
            var url = new URL(link.href);
            var section = url.hash ? document.getElementById(url.hash.slice(1)) : null;
            return { link: link, section: section, region: section ? section.closest('section') || section : null };
        }).filter(function (item) { return item.section; });
        var queued = false;

        function updateNavigation() {
            var threshold = document.querySelector('.navbar').offsetHeight + 48;
            var activeLink = links[0];
            var nearestTop = -Infinity;
            var atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            sections.forEach(function (item) {
                var top = item.section.getBoundingClientRect().top;
                var bottom = item.region.getBoundingClientRect().bottom;
                if (((top <= threshold && bottom >= threshold) || atEnd) && top > nearestTop) {
                    nearestTop = top;
                    activeLink = item.link;
                }
            });
            links.forEach(function (link) {
                var active = link === activeLink;
                link.parentElement.classList.toggle('active', active);
                if (active) {
                    link.setAttribute('aria-current', link.hash ? 'location' : 'page');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
            queued = false;
        }

        function queueNavigationUpdate() {
            if (!queued) {
                queued = true;
                window.requestAnimationFrame(updateNavigation);
            }
        }

        window.addEventListener('scroll', queueNavigationUpdate, { passive: true });
        window.addEventListener('resize', queueNavigationUpdate);
        window.addEventListener('hashchange', queueNavigationUpdate);
        window.addEventListener('load', queueNavigationUpdate);
        updateNavigation();
    }

    // The two publication filters intersect. All clears both.
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.publication-filter-btn'));
    if (filterButtons.length > 0) {
        var selected = { refereed: false, first: false };
        var status = document.querySelector('.publication-filters [role="status"]');
        var total = document.querySelectorAll('.publication-year-group li.research-list-entry').length;
        var yearGroups = Array.prototype.slice.call(document.querySelectorAll('.publication-year-group'));
        filterButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var mode = btn.getAttribute('data-filter');
                if (mode === 'all') {
                    selected.refereed = selected.first = false;
                } else {
                    selected[mode] = !selected[mode];
                }
                filterButtons.forEach(function (b) {
                    var key = b.getAttribute('data-filter');
                    var active = key === 'all' ? !selected.refereed && !selected.first : selected[key];
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                var shown = 0;
                yearGroups.forEach(function (group) {
                    var items = Array.prototype.slice.call(group.querySelectorAll('li.research-list-entry'));
                    var visibleCount = 0;
                    items.forEach(function (li) {
                        var show = (!selected.refereed || li.getAttribute('data-refereed') === 'true') &&
                            (!selected.first || li.getAttribute('data-first-author') === 'true');
                        li.hidden = !show;
                        if (show) { visibleCount += 1; }
                    });
                    shown += visibleCount;
                    group.hidden = visibleCount === 0;
                    var yearLink = document.querySelector('#navbar-year [data-year-link="' + group.getAttribute('data-year') + '"]');
                    if (yearLink) {
                        yearLink.hidden = group.hidden;
                        if (group.hidden && yearLink.hash === window.location.hash) {
                            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
                        }
                    }
                });
                status.textContent = 'Showing ' + shown + ' of ' + total;
                if ($.fn.scrollspy) { $('body').scrollspy('refresh'); }
            });
        });
    }

    // One-click copy for the profile Email pill (keeps mailto: fallback for right-click / modifier click).
    var copyEmailLinks = Array.prototype.slice.call(document.querySelectorAll('[data-copy-email]'));
    copyEmailLinks.forEach(function (link) {
        var resetTimer = null;
        link.addEventListener('click', function (evt) {
            if (evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey) { return; }
            var email = link.getAttribute('data-copy-email');
            if (!email) { return; }
            evt.preventDefault();
            var showCopied = function () {
                var label = link.querySelector('span');
                var icon = link.querySelector('i');
                if (resetTimer) { window.clearTimeout(resetTimer); }
                link.classList.add('is-copied');
                if (label) { label.textContent = 'Copied'; }
                if (icon) { icon.className = 'fa-solid fa-check'; }
                resetTimer = window.setTimeout(function () {
                    link.classList.remove('is-copied');
                    if (label) { label.textContent = 'Email'; }
                    if (icon) { icon.className = 'fa-regular fa-envelope'; }
                }, 1800);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(showCopied, function () {
                    window.location.href = link.href;
                });
            } else {
                var helper = document.createElement('textarea');
                helper.value = email;
                helper.setAttribute('readonly', '');
                helper.style.position = 'fixed';
                helper.style.opacity = '0';
                document.body.appendChild(helper);
                helper.select();
                try {
                    document.execCommand('copy');
                    showCopied();
                } catch (e) {
                    window.location.href = link.href;
                }
                document.body.removeChild(helper);
            }
        });
    });
});
