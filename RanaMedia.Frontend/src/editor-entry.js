import { Editor, Node, Mark, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { TextStyle, FontFamily } from '@tiptap/extension-text-style';
import { Plugin, PluginKey, NodeSelection } from '@tiptap/pm/state';

function toSafeEmbedUrl(rawUrl) {
  if (!rawUrl) return null;
  var url = String(rawUrl).trim();
  try {
    var u = new URL(url);
    var host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/embed/')) return 'https://www.youtube.com' + u.pathname;
      if (u.pathname.startsWith('/shorts/')) {
        var sid = u.pathname.split('/')[2];
        if (sid) return 'https://www.youtube.com/embed/' + encodeURIComponent(sid);
      }
      var v = u.searchParams.get('v');
      if (v) return 'https://www.youtube.com/embed/' + encodeURIComponent(v);
    } else if (host === 'youtu.be') {
      var id = u.pathname.replace(/^\//, '').split('/')[0];
      if (id) return 'https://www.youtube.com/embed/' + encodeURIComponent(id);
    } else if (host === 'youtube-nocookie.com' && u.pathname.startsWith('/embed/')) {
      return 'https://www.youtube-nocookie.com' + u.pathname;
    } else if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      var m = u.pathname.match(/(\d+)/);
      if (m) return 'https://player.vimeo.com/video/' + m[1];
    }
  } catch (_) {
    return null;
  }
  return null;
}

function isAllowedIframeSrc(src) {
  if (!src) return false;
  return /^https:\/\/(www\.youtube\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(src);
}

var Pullquote = Node.create({
  name: 'pullquote',
  group: 'block',
  content: 'inline*',
  defining: true,
  parseHTML: function () {
    return [{ tag: 'p.pullquote', priority: 60 }];
  },
  renderHTML: function (_a) {
    var HTMLAttributes = _a.HTMLAttributes;
    return ['p', mergeAttributes({ class: 'pullquote' }, HTMLAttributes), 0];
  },
  addCommands: function () {
    return {
      togglePullquote: function () {
        return function (_a) {
          var commands = _a.commands, state = _a.state;
          if (state.selection.$from.parent.type.name === 'pullquote') {
            return commands.setNode('paragraph');
          }
          return commands.setNode('pullquote');
        };
      }
    };
  },
  addKeyboardShortcuts: function () {
    return {
      Enter: function () {
        if (this.editor.isActive('pullquote')) {
          return this.editor.chain().splitBlock().setNode('paragraph').run();
        }
        return false;
      }
    };
  }
});

var Dropcap = Mark.create({
  name: 'dropcap',
  parseHTML: function () {
    return [{ tag: 'span.ld-dropcap' }];
  },
  renderHTML: function (_a) {
    var HTMLAttributes = _a.HTMLAttributes;
    return ['span', mergeAttributes({ class: 'ld-dropcap' }, HTMLAttributes), 0];
  }
});

var EditorialImage = Node.create({
  name: 'editorialImage',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addOptions: function () {
    return {
      resolveUrl: function (u) { return u; },
      onEditAlt: null
    };
  },
  addAttributes: function () {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      width: { default: '100%' }
    };
  },
  parseHTML: function () {
    return [
      {
        tag: 'figure.article-figure',
        priority: 60,
        getAttrs: function (dom) {
          var img = dom.querySelector('img');
          if (!img) return false;
          var cap = dom.querySelector('figcaption');
          var w = dom.getAttribute('data-width') || img.style.width || '100%';
          return {
            src: img.getAttribute('data-raw-src') || img.getAttribute('src') || '',
            alt: img.getAttribute('alt') || '',
            caption: cap ? cap.textContent : '',
            width: w
          };
        }
      },
      {
        tag: 'img[src]',
        priority: 50,
        getAttrs: function (dom) {
          return {
            src: dom.getAttribute('data-raw-src') || dom.getAttribute('src') || '',
            alt: dom.getAttribute('alt') || '',
            caption: dom.getAttribute('title') || '',
            width: dom.style && dom.style.width ? dom.style.width : '100%'
          };
        }
      }
    ];
  },
  renderHTML: function (_a) {
    var node = _a.node;
    var w = node.attrs.width || '100%';
    var imgAttrs = {
      src: node.attrs.src || '',
      alt: node.attrs.alt || '',
      style: w !== '100%' ? 'width:' + w + ';' : null
    };
    if (node.attrs.caption) {
      return [
        'figure',
        { class: 'article-figure', 'data-width': w },
        ['img', imgAttrs],
        ['figcaption', {}, node.attrs.caption]
      ];
    }
    if (w !== '100%') {
      return [
        'figure',
        { class: 'article-figure', 'data-width': w },
        ['img', imgAttrs]
      ];
    }
    return ['img', imgAttrs];
  },
  addNodeView: function () {
    var extension = this;
    return function (_a) {
      var node = _a.node, view = _a.view, getPos = _a.getPos;
      var dom = document.createElement('figure');
      dom.className = 'article-figure editor-figure-node';
      dom.setAttribute('data-width', node.attrs.width || '100%');
      dom.contentEditable = 'false';

      var toolbar = document.createElement('div');
      toolbar.className = 'editor-node-toolbar';

      var sizes = ['50%', '75%', '100%'];
      sizes.forEach(function (sz) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'editor-node-btn' + ((node.attrs.width || '100%') === sz ? ' is-active' : '');
        btn.textContent = sz;
        btn.title = 'Ölçü: ' + sz;
        btn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
        btn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var pos = typeof getPos === 'function' ? getPos() : null;
          if (pos === null || pos === undefined) return;
          view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { width: sz })));
        });
        toolbar.appendChild(btn);
      });

      var altBtn = document.createElement('button');
      altBtn.type = 'button';
      altBtn.className = 'editor-node-btn';
      altBtn.textContent = node.attrs.alt ? 'Alt ✓' : 'Alt +';
      altBtn.title = 'SEO Alt mətni düzəlt';
      altBtn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
      altBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (typeof extension.options.onEditAlt === 'function') {
          extension.options.onEditAlt(node.attrs.alt || '', function (nextAlt) {
            var pos = typeof getPos === 'function' ? getPos() : null;
            if (pos === null || pos === undefined) return;
            view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { alt: nextAlt })));
          });
        }
      });
      toolbar.appendChild(altBtn);

      var upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'editor-node-btn';
      upBtn.textContent = '↑';
      upBtn.title = 'Yuxarı daşı';
      upBtn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
      upBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos === null || pos === undefined || pos === 0) return;
        var $pos = view.state.doc.resolve(pos);
        var idx = $pos.index(0);
        if (idx <= 0) return;
        var prevNode = view.state.doc.child(idx - 1);
        var prevPos = pos - prevNode.nodeSize;
        var tr = view.state.tr.delete(pos, pos + node.nodeSize).insert(prevPos, node);
        tr.setSelection(NodeSelection.create(tr.doc, prevPos));
        view.dispatch(tr);
      });
      toolbar.appendChild(upBtn);

      var downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'editor-node-btn';
      downBtn.textContent = '↓';
      downBtn.title = 'Aşağı daşı';
      downBtn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
      downBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos === null || pos === undefined) return;
        var $pos = view.state.doc.resolve(pos);
        var idx = $pos.index(0);
        if (idx >= view.state.doc.childCount - 1) return;
        var nextNode = view.state.doc.child(idx + 1);
        var insertAt = pos + nextNode.nodeSize;
        var tr = view.state.tr.delete(pos, pos + node.nodeSize).insert(insertAt, node);
        tr.setSelection(NodeSelection.create(tr.doc, insertAt));
        view.dispatch(tr);
      });
      toolbar.appendChild(downBtn);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'editor-node-btn editor-node-btn--danger';
      delBtn.textContent = '✕';
      delBtn.title = 'Şəkli sil';
      delBtn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
      delBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos === null || pos === undefined) return;
        view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize));
      });
      toolbar.appendChild(delBtn);

      var imgWrap = document.createElement('div');
      imgWrap.className = 'editor-figure-img-wrap';
      imgWrap.style.width = node.attrs.width || '100%';

      var img = document.createElement('img');
      img.src = extension.options.resolveUrl(node.attrs.src || '');
      img.alt = node.attrs.alt || '';
      img.draggable = true;

      var resizeHandle = document.createElement('div');
      resizeHandle.className = 'editor-img-resize-handle';
      resizeHandle.title = 'Ölçünü dəyişmək üçün sürüşdürün';
      resizeHandle.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var startX = ev.clientX;
        var parentW = dom.getBoundingClientRect().width || 680;
        var startW = imgWrap.getBoundingClientRect().width || parentW;
        function onMove(mv) {
          var dx = mv.clientX - startX;
          var nextPct = Math.max(25, Math.min(100, Math.round(((startW + dx) / parentW) * 100)));
          imgWrap.style.width = nextPct + '%';
        }
        function onUp() {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          var pos = typeof getPos === 'function' ? getPos() : null;
          if (pos !== null && pos !== undefined) {
            view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { width: imgWrap.style.width })));
          }
        }
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      imgWrap.appendChild(img);
      imgWrap.appendChild(resizeHandle);

      var captionInput = document.createElement('input');
      captionInput.type = 'text';
      captionInput.className = 'editor-figcaption-input';
      captionInput.placeholder = 'Şəkil altı mətn əlavə edin (istəyə bağlı)…';
      captionInput.value = node.attrs.caption || '';
      captionInput.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      captionInput.addEventListener('keydown', function (e) { e.stopPropagation(); });
      captionInput.addEventListener('change', function () {
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos === null || pos === undefined) return;
        view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { caption: captionInput.value })));
      });
      captionInput.addEventListener('input', function () {
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos === null || pos === undefined) return;
        view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { caption: captionInput.value })));
      });

      dom.appendChild(toolbar);
      dom.appendChild(imgWrap);
      dom.appendChild(captionInput);

      return {
        dom: dom,
        update: function (updatedNode) {
          if (updatedNode.type.name !== 'editorialImage') return false;
          node = updatedNode;
          var w = updatedNode.attrs.width || '100%';
          dom.setAttribute('data-width', w);
          imgWrap.style.width = w;
          var resolved = extension.options.resolveUrl(updatedNode.attrs.src || '');
          if (img.getAttribute('src') !== resolved) img.src = resolved;
          img.alt = updatedNode.attrs.alt || '';
          altBtn.textContent = updatedNode.attrs.alt ? 'Alt ✓' : 'Alt +';
          if (document.activeElement !== captionInput) {
            captionInput.value = updatedNode.attrs.caption || '';
          }
          Array.from(toolbar.children).slice(0, 3).forEach(function (b, idx) {
            b.classList.toggle('is-active', sizes[idx] === w);
          });
          return true;
        },
        stopEvent: function (ev) {
          return ev.target === captionInput || toolbar.contains(ev.target) || ev.target === resizeHandle;
        }
      };
    };
  }
});

var VideoEmbed = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes: function () {
    return {
      src: { default: '' },
      title: { default: 'Video' }
    };
  },
  parseHTML: function () {
    return [
      {
        tag: 'div.article-video-embed',
        priority: 60,
        getAttrs: function (dom) {
          var iframe = dom.querySelector('iframe');
          if (!iframe) return false;
          var src = iframe.getAttribute('src') || '';
          if (!isAllowedIframeSrc(src)) return false;
          return { src: src, title: iframe.getAttribute('title') || 'Video' };
        }
      },
      {
        tag: 'iframe[src]',
        priority: 50,
        getAttrs: function (dom) {
          var src = dom.getAttribute('src') || '';
          if (!isAllowedIframeSrc(src)) return false;
          return { src: src, title: dom.getAttribute('title') || 'Video' };
        }
      }
    ];
  },
  renderHTML: function (_a) {
    var node = _a.node;
    return [
      'div',
      { class: 'article-video-embed' },
      ['iframe', {
        src: node.attrs.src || '',
        title: node.attrs.title || 'Video',
        allowfullscreen: 'true',
        loading: 'lazy'
      }]
    ];
  },
  addNodeView: function () {
    return function (_a) {
      var node = _a.node, view = _a.view, getPos = _a.getPos;
      var dom = document.createElement('div');
      dom.className = 'editor-video-node';
      dom.contentEditable = 'false';

      var toolbar = document.createElement('div');
      toolbar.className = 'editor-node-toolbar';
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'editor-node-btn editor-node-btn--danger';
      delBtn.textContent = 'Videonu sil ✕';
      delBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos !== null && pos !== undefined) {
          view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize));
        }
      });
      toolbar.appendChild(delBtn);

      var frameWrap = document.createElement('div');
      frameWrap.className = 'article-video-embed';
      var iframe = document.createElement('iframe');
      iframe.src = node.attrs.src || '';
      iframe.title = node.attrs.title || 'Video';
      iframe.allowFullscreen = true;
      frameWrap.appendChild(iframe);

      dom.appendChild(toolbar);
      dom.appendChild(frameWrap);
      return { dom: dom };
    };
  }
});

var LinkEmbed = Node.create({
  name: 'linkEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes: function () {
    return {
      href: { default: '' },
      title: { default: '' }
    };
  },
  parseHTML: function () {
    return [
      {
        tag: 'a.article-link-embed',
        priority: 60,
        getAttrs: function (dom) {
          var tEl = dom.querySelector('.article-link-embed__title');
          return {
            href: dom.getAttribute('href') || '',
            title: tEl ? tEl.textContent : (dom.textContent || '')
          };
        }
      }
    ];
  },
  renderHTML: function (_a) {
    var node = _a.node;
    var href = node.attrs.href || '#';
    var title = node.attrs.title || href;
    return [
      'a',
      {
        class: 'article-link-embed',
        href: href,
        target: '_blank',
        rel: 'noopener noreferrer'
      },
      ['span', { class: 'article-link-embed__title' }, title],
      ['span', { class: 'article-link-embed__url' }, href]
    ];
  },
  addNodeView: function () {
    return function (_a) {
      var node = _a.node, view = _a.view, getPos = _a.getPos;
      var dom = document.createElement('div');
      dom.className = 'editor-embed-node';
      dom.contentEditable = 'false';

      var card = document.createElement('div');
      card.className = 'article-link-embed';

      var titleEl = document.createElement('span');
      titleEl.className = 'article-link-embed__title';
      titleEl.textContent = node.attrs.title || node.attrs.href;

      var urlEl = document.createElement('span');
      urlEl.className = 'article-link-embed__url';
      urlEl.textContent = node.attrs.href;

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'editor-embed-del';
      delBtn.textContent = 'Sil ✕';
      delBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var pos = typeof getPos === 'function' ? getPos() : null;
        if (pos !== null && pos !== undefined) {
          view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize));
        }
      });

      card.appendChild(titleEl);
      card.appendChild(urlEl);
      dom.appendChild(card);
      dom.appendChild(delBtn);
      return { dom: dom };
    };
  }
});

function sanitizeEditorialHtml(rawHtml) {
  var tpl = document.createElement('template');
  tpl.innerHTML = rawHtml || '';

  var disallowedTags = ['script', 'style', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button', 'meta', 'link'];
  disallowedTags.forEach(function (tag) {
    tpl.content.querySelectorAll(tag).forEach(function (el) { el.remove(); });
  });

  tpl.content.querySelectorAll('iframe').forEach(function (el) {
    var src = el.getAttribute('src') || '';
    if (!isAllowedIframeSrc(src)) el.remove();
  });

  tpl.content.querySelectorAll('*').forEach(function (el) {
    Array.from(el.attributes).forEach(function (attr) {
      var name = attr.name.toLowerCase();
      var val = String(attr.value || '').trim();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'src') && /^(javascript|vbscript|data:text\/html):/i.test(val)) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return tpl.innerHTML;
}

window.RanaTipTap = {
  Editor: Editor,
  StarterKit: StarterKit,
  Placeholder: Placeholder,
  TextStyle: TextStyle,
  FontFamily: FontFamily,
  Pullquote: Pullquote,
  Dropcap: Dropcap,
  EditorialImage: EditorialImage,
  VideoEmbed: VideoEmbed,
  LinkEmbed: LinkEmbed,
  Plugin: Plugin,
  PluginKey: PluginKey,
  toSafeEmbedUrl: toSafeEmbedUrl,
  sanitizeEditorialHtml: sanitizeEditorialHtml
};
