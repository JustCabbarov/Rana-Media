/* ==========================================================================
   Rana Studio — Medium-Style WYSIWYG Editorial Rich Text Editor (TipTap)
   ========================================================================== */
(function (global) {
  'use strict';

  var Rana = (global.Rana = global.Rana || {});
  var U = Rana.utils;
  var UI = Rana.ui;

  var FONT_OPTIONS = [
    { id: 'newsreader',   label: 'Newsreader (Serif)',       css: "var(--font-serif)" },
    { id: 'lora',         label: 'Lora (Serif)',             css: "var(--font-lora)" },
    { id: 'merriweather', label: 'Merriweather (Serif)',     css: "var(--font-merriweather)" },
    { id: 'playfair',     label: 'Playfair Display (Serif)', css: "var(--font-playfair)" },
    { id: 'pt-serif',     label: 'PT Serif (Serif)',         css: "var(--font-pt-serif)" },
    { id: 'teachers',     label: 'Teachers (Sans)',          css: "var(--font-heading)" },
    { id: 'inter',        label: 'Inter (Sans)',             css: "var(--font-inter)" },
    { id: 'open-sans',    label: 'Open Sans (Sans)',         css: "var(--font-open-sans)" },
    { id: 'roboto',       label: 'Roboto (Sans)',            css: "var(--font-roboto)" }
  ];

  function unwrapArticleFont(html) {
    var raw = html || '';
    var font = 'newsreader';
    var tmp = document.createElement('div');
    tmp.innerHTML = raw;
    var first = tmp.firstElementChild;
    if (tmp.children.length === 1 && first && first.classList.contains('article-font-scope')) {
      var df = first.getAttribute('data-font');
      if (df && FONT_OPTIONS.some(function (f) { return f.id === df; })) {
        font = df;
      }
      raw = first.innerHTML;
    }
    return { font: font, innerHtml: raw || '<p></p>' };
  }

  function wrapArticleFont(innerHtml, font) {
    var clean = global.RanaTipTap.sanitizeEditorialHtml(innerHtml || '<p></p>');
    if (font && font !== 'newsreader') {
      return '<div class="article-font-scope" data-font="' + U.escapeHtml(font) + '">' + clean + '</div>';
    }
    return clean;
  }

  function createSvg(paths, size) {
    var s = size || 16;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  var ICONS = {
    plus: createSvg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 18),
    image: createSvg('<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>', 16),
    link: createSvg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', 16),
    video: createSvg('<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>', 16),
    code: createSvg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 16),
    divider: createSvg('<line x1="3" y1="12" x2="21" y2="12"/>', 16),
    pullquote: createSvg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>', 16),
    ul: createSvg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>', 16),
    ol: createSvg('<line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>', 16)
  };

  function openImageInsertDialog(onUploadFile, onInsertUrl, tr) {
    var html =
      '<h3 class="font-heading" style="margin:0 0 8px;font-size:22px;">' + U.escapeHtml(tr('imgModalTitle')) + '</h3>' +
      '<p style="margin:0 0 16px;font-size:14px;color:var(--color-text-secondary);">' + U.escapeHtml(tr('imgModalSub')) + '</p>' +
      '<div class="form-grid" style="gap:14px;">' +
        '<div style="padding:14px;background:var(--color-primary-tint);border:1px dashed var(--color-primary-hover);border-radius:8px;text-align:center;">' +
          '<label class="aeon-btn" style="cursor:pointer;">' +
            U.escapeHtml(tr('imgUploadDevice')) +
            '<input type="file" id="wysiwyg-img-file" accept="image/*" class="hidden" />' +
          '</label>' +
          '<div style="margin-top:8px;font-size:12px;color:var(--color-text-secondary);">' + U.escapeHtml(tr('imgDragHint')) + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;color:var(--color-text-secondary);font-size:12px;">' +
          '<span style="flex:1;height:1px;background:var(--border-hairline);"></span>' +
          '<span>' + U.escapeHtml(tr('orLabel')) + '</span>' +
          '<span style="flex:1;height:1px;background:var(--border-hairline);"></span>' +
        '</div>' +
        '<form id="wysiwyg-img-url-form" class="form-grid" style="gap:10px;">' +
          '<div class="field-group"><label class="field-label">' + U.escapeHtml(tr('imgPasteUrl')) + '</label>' +
            '<input type="url" id="wysiwyg-img-url" class="field-input" placeholder="https://..." required />' +
          '</div>' +
          '<div class="field-group"><label class="field-label">' + U.escapeHtml(tr('imgAltLabel')) + '</label>' +
            '<input type="text" id="wysiwyg-img-alt" class="field-input" placeholder="' + U.escapeHtml(tr('imgAltPh')) + '" />' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">' +
            '<button type="button" class="aeon-btn aeon-btn--ghost" id="wysiwyg-img-cancel">' + U.escapeHtml(tr('cancelBtn')) + '</button>' +
            '<button type="submit" class="aeon-btn">' + U.escapeHtml(tr('insertBtn')) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    UI.openModal(html, '460px');

    var fileEl = document.getElementById('wysiwyg-img-file');
    var formEl = document.getElementById('wysiwyg-img-url-form');
    var cancelEl = document.getElementById('wysiwyg-img-cancel');

    if (cancelEl) cancelEl.addEventListener('click', UI.closeModal);
    if (fileEl) {
      fileEl.addEventListener('change', function () {
        if (!fileEl.files || !fileEl.files[0]) return;
        var file = fileEl.files[0];
        UI.closeModal();
        onUploadFile(file);
      });
    }
    if (formEl) {
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        var url = (document.getElementById('wysiwyg-img-url').value || '').trim();
        var alt = (document.getElementById('wysiwyg-img-alt').value || '').trim();
        if (!url) return;
        UI.closeModal();
        onInsertUrl(url, alt);
      });
    }
  }

  Rana.WysiwygEditor = {
    FONT_OPTIONS: FONT_OPTIONS,

    create: function (opts) {
      opts = opts || {};
      var TT = global.RanaTipTap;
      if (!TT) {
        throw new Error('RanaTipTap bundle not loaded.');
      }

      var container = opts.container;
      var tr = opts.t || function (k) { return k; };
      var initialParsed = unwrapArticleFont(opts.initialHtml || '<p></p>');
      var articleFont = initialParsed.font;
      var plusOpen = false;
      var destroyed = false;

      container.innerHTML =
        '<div class="medium-editor-shell">' +
          '<div class="medium-editor-meta-bar">' +
            '<div class="medium-font-picker">' +
              '<label class="medium-font-picker__label" for="medium-article-font">' + U.escapeHtml(tr('lblArticleFont')) + '</label>' +
              '<select id="medium-article-font" class="medium-font-select">' +
                FONT_OPTIONS.map(function (f) {
                  return '<option value="' + f.id + '"' + (f.id === articleFont ? ' selected' : '') + '>' + U.escapeHtml(f.label) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="medium-shortcut-hint">' + U.escapeHtml(tr('editorShortcutHint')) + '</div>' +
          '</div>' +
          '<div class="medium-canvas-wrap" id="medium-canvas-wrap">' +
            '<div class="medium-plus-rail" id="medium-plus-rail" style="display:none;">' +
              '<button type="button" class="medium-plus-btn" id="medium-plus-btn" title="' + U.escapeHtml(tr('plusMenuTitle')) + '" aria-label="' + U.escapeHtml(tr('plusMenuTitle')) + '">' + ICONS.plus + '</button>' +
              '<div class="medium-plus-palette" id="medium-plus-palette">' +
                '<button type="button" class="medium-plus-item" data-block="image" title="' + U.escapeHtml(tr('blkImage')) + '">' + ICONS.image + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkImage')) + '</span></button>' +
                '<button type="button" class="medium-plus-item" data-block="linkEmbed" title="' + U.escapeHtml(tr('blkLinkEmbed')) + '">' + ICONS.link + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkLinkEmbed')) + '</span></button>' +
                '<button type="button" class="medium-plus-item" data-block="video" title="' + U.escapeHtml(tr('blkVideo')) + '">' + ICONS.video + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkVideo')) + '</span></button>' +
                '<button type="button" class="medium-plus-item" data-block="codeBlock" title="' + U.escapeHtml(tr('blkCode')) + '">' + ICONS.code + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkCode')) + '</span></button>' +
                '<button type="button" class="medium-plus-item" data-block="divider" title="' + U.escapeHtml(tr('blkDivider')) + '">' + ICONS.divider + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkDivider')) + '</span></button>' +
                '<button type="button" class="medium-plus-item" data-block="pullquote" title="' + U.escapeHtml(tr('blkPullquote')) + '">' + ICONS.pullquote + '<span class="medium-plus-tip">' + U.escapeHtml(tr('blkPullquote')) + '</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="medium-bubble-bar" id="medium-bubble-bar" role="toolbar" aria-label="' + U.escapeHtml(tr('bubbleToolbarAria')) + '" style="display:none;">' +
              '<button type="button" class="medium-bubble-btn" data-cmd="bold" title="' + U.escapeHtml(tr('fmtBold')) + '"><strong>B</strong></button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="italic" title="' + U.escapeHtml(tr('fmtItalic')) + '"><em>I</em></button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="underline" title="' + U.escapeHtml(tr('fmtUnderline')) + '"><u>U</u></button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="link" title="' + U.escapeHtml(tr('fmtLink')) + '">' + ICONS.link + '</button>' +
              '<span class="medium-bubble-sep"></span>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="h2" title="H2">H2</button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="h3" title="H3">H3</button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="blockquote" title="' + U.escapeHtml(tr('fmtQuote')) + '">' + ICONS.pullquote + '</button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="pullquote" title="' + U.escapeHtml(tr('blkPullquote')) + '">“”</button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="bulletList" title="' + U.escapeHtml(tr('fmtBullets')) + '">' + ICONS.ul + '</button>' +
              '<button type="button" class="medium-bubble-btn" data-cmd="orderedList" title="' + U.escapeHtml(tr('fmtNumbers')) + '">' + ICONS.ol + '</button>' +
              '<span class="medium-bubble-sep"></span>' +
              '<select id="medium-sel-font" class="medium-bubble-select" title="' + U.escapeHtml(tr('fmtFontSel')) + '">' +
                '<option value="">' + U.escapeHtml(tr('fontDefaultOpt')) + '</option>' +
                FONT_OPTIONS.map(function (f) {
                  return '<option value="' + f.id + '">' + U.escapeHtml(f.label.split(' ')[0]) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div id="medium-tiptap-mount" class="medium-tiptap-mount"></div>' +
          '</div>' +
        '</div>';

      var canvasWrap = document.getElementById('medium-canvas-wrap');
      var mountEl = document.getElementById('medium-tiptap-mount');
      var plusRail = document.getElementById('medium-plus-rail');
      var plusBtn = document.getElementById('medium-plus-btn');
      var bubbleBar = document.getElementById('medium-bubble-bar');
      var articleFontSelect = document.getElementById('medium-article-font');
      var selFontSelect = document.getElementById('medium-sel-font');

      async function handleImageFileUpload(file, insertPos) {
        if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
        try {
          if (typeof opts.onUploadImage === 'function') {
            var uploaded = await opts.onUploadImage(file);
            if (!uploaded || !uploaded.url) return;
            var alt = uploaded.alt || '';
            var attrs = { src: uploaded.url, alt: alt, caption: '', width: '100%' };
            if (typeof insertPos === 'number') {
              editor.chain().focus().insertContentAt(insertPos, { type: 'editorialImage', attrs: attrs }).run();
            } else {
              editor.chain().focus().insertContent({ type: 'editorialImage', attrs: attrs }).run();
            }
          }
        } catch (err) {
          UI.toast((err && err.message) || tr('toastUploadErr'), 'warn');
        }
      }

      var editor = new TT.Editor({
        element: mountEl,
        content: initialParsed.innerHtml,
        extensions: [
          TT.StarterKit.configure({
            heading: { levels: [2, 3] },
            link: {
              openOnClick: false,
              autolink: true,
              HTMLAttributes: {
                target: '_blank',
                rel: 'noopener noreferrer'
              }
            }
          }),
          TT.Placeholder.configure({
            placeholder: function (_a) {
              var node = _a.node;
              if (node.type.name === 'heading') return tr('phHeadingInline');
              if (node.type.name === 'pullquote') return tr('phPullquoteInline');
              return tr('phStoryEditor');
            },
            showOnlyCurrent: true
          }),
          TT.TextStyle,
          TT.FontFamily,
          TT.Pullquote,
          TT.Dropcap,
          TT.EditorialImage.configure({
            resolveUrl: function (u) { return U.resolveMediaUrl(u); },
            onEditAlt: function (currentAlt, applyCb) {
              UI.promptModal({
                title: tr('imgAltLabel'),
                message: tr('promptImgAlt'),
                defaultValue: currentAlt || '',
                placeholder: tr('imgAltPh')
              }).then(function (val) {
                if (val !== null) applyCb(val.trim());
              });
            }
          }),
          TT.VideoEmbed,
          TT.LinkEmbed
        ],
        editorProps: {
          attributes: {
            class: 'article-content article-prose medium-prosemirror',
            'data-font': articleFont,
            spellcheck: 'true'
          },
          handleDrop: function (view, event, _slice, moved) {
            if (moved || !event.dataTransfer || !event.dataTransfer.files || !event.dataTransfer.files.length) {
              return false;
            }
            var file = Array.from(event.dataTransfer.files).find(function (f) { return f.type && f.type.indexOf('image/') === 0; });
            if (!file) return false;
            event.preventDefault();
            var coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
            handleImageFileUpload(file, coords ? coords.pos : undefined);
            return true;
          },
          handlePaste: function (_view, event) {
            var items = event.clipboardData && event.clipboardData.items;
            if (!items) return false;
            for (var i = 0; i < items.length; i++) {
              if (items[i].type && items[i].type.indexOf('image/') === 0) {
                var file = items[i].getAsFile();
                if (file) {
                  event.preventDefault();
                  handleImageFileUpload(file);
                  return true;
                }
              }
            }
            return false;
          }
        },
        onUpdate: function () {
          updateFloatingControls();
          if (typeof opts.onChange === 'function') {
            opts.onChange(getHtml());
          }
        },
        onSelectionUpdate: function () {
          updateFloatingControls();
        },
        onFocus: function () {
          updateFloatingControls();
        }
      });

      function closePlusMenu() {
        plusOpen = false;
        plusRail.classList.remove('is-open');
      }

      function updateFloatingControls() {
        if (destroyed || !editor || !editor.view) return;
        var state = editor.state;
        var sel = state.selection;
        var view = editor.view;
        var wrapRect = canvasWrap.getBoundingClientRect();

        // 1. Update Bubble Toolbar on non-empty text selection
        if (!sel.empty && sel.$from.parent.isTextblock) {
          closePlusMenu();
          plusRail.style.display = 'none';
          try {
            var startCoord = view.coordsAtPos(sel.from);
            var endCoord = view.coordsAtPos(sel.to);
            bubbleBar.style.display = 'inline-flex';
            var barW = bubbleBar.offsetWidth || 420;
            var centerLeft = ((startCoord.left + endCoord.right) / 2) - wrapRect.left - (barW / 2);
            var maxLeft = Math.max(8, wrapRect.width - barW - 8);
            var clampedLeft = Math.max(8, Math.min(maxLeft, centerLeft));
            var topPos = Math.min(startCoord.top, endCoord.top) - wrapRect.top - 50;
            if (topPos < -40) topPos = Math.max(startCoord.bottom, endCoord.bottom) - wrapRect.top + 8;
            bubbleBar.style.left = clampedLeft + 'px';
            bubbleBar.style.top = topPos + 'px';

            bubbleBar.querySelectorAll('[data-cmd]').forEach(function (btn) {
              var cmd = btn.getAttribute('data-cmd');
              var active = false;
              if (cmd === 'h2') active = editor.isActive('heading', { level: 2 });
              else if (cmd === 'h3') active = editor.isActive('heading', { level: 3 });
              else active = editor.isActive(cmd);
              btn.classList.toggle('is-active', active);
            });

            var curFontCss = (editor.getAttributes('textStyle') || {}).fontFamily || '';
            var matchedFont = FONT_OPTIONS.find(function (f) { return curFontCss.indexOf(f.id) !== -1 || curFontCss === f.css; });
            selFontSelect.value = matchedFont ? matchedFont.id : '';
          } catch (_) {
            bubbleBar.style.display = 'none';
          }
          return;
        }

        bubbleBar.style.display = 'none';

        // 2. Update Medium "+" button on empty paragraph
        var parent = sel.$from.parent;
        var isEmptyParagraph = parent && parent.type.name === 'paragraph' && parent.content.size === 0 && sel.empty;
        if (isEmptyParagraph && editor.isFocused) {
          try {
            var domNode = view.nodeDOM(sel.$from.before());
            if (domNode && domNode.getBoundingClientRect) {
              var rect = domNode.getBoundingClientRect();
              plusRail.style.display = 'flex';
              plusRail.style.top = (rect.top - wrapRect.top + (rect.height / 2) - 18) + 'px';
              return;
            }
          } catch (_) {}
        }
        if (!plusOpen) {
          plusRail.style.display = 'none';
        }
      }

      plusBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      plusBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        plusOpen = !plusOpen;
        plusRail.classList.toggle('is-open', plusOpen);
      });

      plusRail.querySelectorAll('[data-block]').forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
        btn.addEventListener('click', async function (e) {
          e.preventDefault();
          e.stopPropagation();
          var kind = btn.getAttribute('data-block');
          closePlusMenu();

          if (kind === 'image') {
            openImageInsertDialog(
              function (file) { handleImageFileUpload(file); },
              function (url, alt) {
                editor.chain().focus().insertContent({
                  type: 'editorialImage',
                  attrs: { src: url, alt: alt || '', caption: '', width: '100%' }
                }).run();
              },
              tr
            );
          } else if (kind === 'linkEmbed') {
            var href = await UI.promptModal({
              title: tr('blkLinkEmbed'),
              message: tr('promptLinkUrl'),
              defaultValue: 'https://',
              required: true
            });
            if (!href || !href.trim()) return;
            var linkTitle = await UI.promptModal({
              title: tr('blkLinkTitle'),
              message: tr('promptLinkEmbedTitle'),
              defaultValue: href.trim()
            });
            editor.chain().focus().insertContent({
              type: 'linkEmbed',
              attrs: { href: href.trim(), title: (linkTitle && linkTitle.trim()) || href.trim() }
            }).run();
          } else if (kind === 'video') {
            var vUrl = await UI.promptModal({
              title: tr('blkVideo'),
              message: tr('promptVideoUrl'),
              placeholder: 'https://www.youtube.com/watch?v=...',
              required: true
            });
            if (!vUrl || !vUrl.trim()) return;
            var embed = TT.toSafeEmbedUrl(vUrl.trim());
            if (!embed) {
              UI.toast(tr('toastInvalidVideoUrl'), 'warn');
              return;
            }
            editor.chain().focus().insertContent({
              type: 'videoEmbed',
              attrs: { src: embed, title: 'Video' }
            }).run();
          } else if (kind === 'codeBlock') {
            editor.chain().focus().toggleCodeBlock().run();
          } else if (kind === 'divider') {
            editor.chain().focus().setHorizontalRule().run();
          } else if (kind === 'pullquote') {
            editor.chain().focus().togglePullquote().run();
          }
        });
      });

      bubbleBar.querySelectorAll('[data-cmd]').forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
        btn.addEventListener('click', async function (e) {
          e.preventDefault();
          var cmd = btn.getAttribute('data-cmd');
          if (cmd === 'bold') editor.chain().focus().toggleBold().run();
          else if (cmd === 'italic') editor.chain().focus().toggleItalic().run();
          else if (cmd === 'underline') editor.chain().focus().toggleUnderline().run();
          else if (cmd === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
          else if (cmd === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
          else if (cmd === 'blockquote') editor.chain().focus().toggleBlockquote().run();
          else if (cmd === 'pullquote') editor.chain().focus().togglePullquote().run();
          else if (cmd === 'bulletList') editor.chain().focus().toggleBulletList().run();
          else if (cmd === 'orderedList') editor.chain().focus().toggleOrderedList().run();
          else if (cmd === 'link') {
            var prevHref = (editor.getAttributes('link') || {}).href || '';
            var url = await UI.promptModal({
              title: tr('fmtLink'),
              message: tr('promptLinkUrl'),
              defaultValue: prevHref || 'https://'
            });
            if (url === null) return;
            if (!url.trim()) {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
            } else {
              editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
            }
          }
          updateFloatingControls();
        });
      });

      selFontSelect.addEventListener('change', function () {
        var val = selFontSelect.value;
        if (!val) {
          editor.chain().focus().unsetFontFamily().run();
        } else {
          var found = FONT_OPTIONS.find(function (f) { return f.id === val; });
          if (found) editor.chain().focus().setFontFamily(found.css).run();
        }
        updateFloatingControls();
      });

      articleFontSelect.addEventListener('change', function () {
        articleFont = articleFontSelect.value || 'newsreader';
        var pm = mountEl.querySelector('.ProseMirror');
        if (pm) pm.setAttribute('data-font', articleFont);
        if (typeof opts.onChange === 'function') opts.onChange(getHtml());
      });

      function onDocClick(ev) {
        if (plusOpen && !plusRail.contains(ev.target)) {
          closePlusMenu();
        }
      }
      document.addEventListener('click', onDocClick);

      function getHtml() {
        return wrapArticleFont(editor.getHTML(), articleFont);
      }

      function setHtml(nextHtml) {
        var parsed = unwrapArticleFont(nextHtml || '<p></p>');
        articleFont = parsed.font;
        articleFontSelect.value = articleFont;
        var pm = mountEl.querySelector('.ProseMirror');
        if (pm) pm.setAttribute('data-font', articleFont);
        editor.commands.setContent(parsed.innerHtml, { emitUpdate: false });
        updateFloatingControls();
      }

      return {
        getHtml: getHtml,
        setHtml: setHtml,
        getArticleFont: function () { return articleFont; },
        setArticleFont: function (f) {
          articleFont = f || 'newsreader';
          articleFontSelect.value = articleFont;
          var pm = mountEl.querySelector('.ProseMirror');
          if (pm) pm.setAttribute('data-font', articleFont);
        },
        focus: function () { editor.commands.focus(); },
        getEditor: function () { return editor; },
        destroy: function () {
          destroyed = true;
          document.removeEventListener('click', onDocClick);
          editor.destroy();
        }
      };
    }
  };
})(window);
