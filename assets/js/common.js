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

    // Publications page client-side filter (All / Refereed / First / Co-First).
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.publication-filter-btn'));
    if (filterButtons.length > 0) {
        var yearGroups = Array.prototype.slice.call(document.querySelectorAll('.publication-year-group'));
        filterButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var mode = btn.getAttribute('data-filter');
                filterButtons.forEach(function (b) {
                    var active = b === btn;
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                yearGroups.forEach(function (group) {
                    var items = Array.prototype.slice.call(group.querySelectorAll('li.research-list-entry'));
                    var visibleCount = 0;
                    items.forEach(function (li) {
                        var show = mode === 'all' ||
                            (mode === 'refereed' && li.getAttribute('data-refereed') === 'true') ||
                            (mode === 'first' && li.getAttribute('data-first-author') === 'true');
                        li.hidden = !show;
                        if (show) { visibleCount += 1; }
                    });
                    group.hidden = visibleCount === 0;
                    var yearLink = document.querySelector('#navbar-year [data-year-link="' + group.getAttribute('data-year') + '"]');
                    if (yearLink) { yearLink.hidden = visibleCount === 0; }
                });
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

    // One-click BibTeX copy on the full Publications page.
    var bibButtons = Array.prototype.slice.call(document.querySelectorAll('.publication-bib-btn'));
    bibButtons.forEach(function (btn) {
        var resetTimer = null;
        btn.addEventListener('click', function () {
            var title = btn.getAttribute('data-bib-title') || '';
            var authors = btn.getAttribute('data-bib-authors') || '';
            var venue = btn.getAttribute('data-bib-venue') || '';
            var year = btn.getAttribute('data-bib-year') || '';
            var url = btn.getAttribute('data-bib-url') || '';

            var firstAuthor = (authors.split(' and ')[0] || 'paper').trim().split(/\s+/);
            var lastName = (firstAuthor[firstAuthor.length - 1] || 'paper').toLowerCase().replace(/[^a-z0-9]/g, '');
            var titleWords = title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) {
                return w && ['a', 'an', 'the', 'for', 'of', 'in', 'on', 'to', 'with', 'via', 'and', 'towards'].indexOf(w) === -1;
            });
            var slug = titleWords[0] || 'work';
            var key = lastName + year + slug;

            var isPreprint = /preprint|under review|technical report/i.test(venue) || !venue;
            var isJournal = /tits|tpami|aij|transactions|journal|surveys/i.test(venue);
            var arxivMatch = url.match(/arxiv\.org\/(?:abs|pdf)\/([0-9]+\.[0-9]+)/i);
            var lines = [];
            if (isPreprint) {
                lines.push('@misc{' + key + ',');
                lines.push('  title={' + title + '},');
                lines.push('  author={' + authors + '},');
                lines.push('  year={' + year + '},');
                if (arxivMatch) {
                    lines.push('  eprint={' + arxivMatch[1] + '},');
                    lines.push('  archivePrefix={arXiv}');
                } else {
                    lines.push('  howpublished={' + (venue || 'Preprint') + '}');
                }
                lines.push('}');
            } else if (isJournal) {
                var jName = venue.replace(/,?\s*\d{4}.*$/, '').trim();
                lines.push('@article{' + key + ',');
                lines.push('  title={' + title + '},');
                lines.push('  author={' + authors + '},');
                lines.push('  journal={' + jName + '},');
                lines.push('  year={' + year + '}');
                lines.push('}');
            } else {
                var cName = venue.replace(/,?\s*\d{4}.*$/, '').trim();
                lines.push('@inproceedings{' + key + ',');
                lines.push('  title={' + title + '},');
                lines.push('  author={' + authors + '},');
                lines.push('  booktitle={' + cName + '},');
                lines.push('  year={' + year + '}');
                lines.push('}');
            }
            var bibtex = lines.join('\n');

            var showCopied = function () {
                var label = btn.querySelector('span');
                var icon = btn.querySelector('i');
                if (resetTimer) { window.clearTimeout(resetTimer); }
                btn.classList.add('is-copied');
                if (label) { label.textContent = 'Copied'; }
                if (icon) { icon.className = 'fa-solid fa-check'; }
                resetTimer = window.setTimeout(function () {
                    btn.classList.remove('is-copied');
                    if (label) { label.textContent = 'BibTeX'; }
                    if (icon) { icon.className = 'fa-solid fa-quote-right'; }
                }, 1800);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(bibtex).then(showCopied);
            } else {
                var helper = document.createElement('textarea');
                helper.value = bibtex;
                helper.setAttribute('readonly', '');
                helper.style.position = 'fixed';
                helper.style.opacity = '0';
                document.body.appendChild(helper);
                helper.select();
                try { document.execCommand('copy'); showCopied(); } catch (e) {}
                document.body.removeChild(helper);
            }
        });
    });
});
