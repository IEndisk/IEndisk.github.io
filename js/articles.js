/* 北寂 Endisk：读取 content/posts.json 并渲染首页列表和文章详情 */
(function () {
  "use strict";

  var DATA_URL = "content/posts.json";

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char];
    });
  }

  function getPosts() {
    return fetch(DATA_URL, { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        return data && Array.isArray(data.posts) ? data.posts : [];
      });
  }

  function visibleSortedPosts(posts) {
    return posts
      .filter(function (post) {
        return post && post.published !== false && post.id && post.title;
      })
      .sort(function (a, b) {
        return String(b.date || "").localeCompare(String(a.date || ""));
      });
  }

  function renderHome() {
    var grid = document.getElementById("articleGrid");
    if (!grid) return;

    var limit = Number(grid.dataset.limit || 3);

    getPosts()
      .then(function (posts) {
        var list = visibleSortedPosts(posts).slice(0, limit);

        if (!list.length) {
          grid.innerHTML = '<p class="article-empty">还没有发布文章。</p>';
          return;
        }

        grid.innerHTML = list
          .map(function (post) {
            var cover = post.cover
              ? '<img class="article-cover" src="' + escapeHTML(post.cover) + '" alt="' + escapeHTML(post.title) + '">'
              : "";

            var excerpt = post.excerpt
              ? '<p class="article-excerpt">' + escapeHTML(post.excerpt) + "</p>"
              : "";

            return (
              '<a class="card article-card" href="article.html?id=' + encodeURIComponent(post.id) + '">' +
              cover +
              "<h3>" + escapeHTML(post.title) + "</h3>" +
              excerpt +
              '<div class="article-date">' + escapeHTML(post.date || "") + "</div>" +
              "</a>"
            );
          })
          .join("");
      })
      .catch(function (error) {
        console.error(error);
        grid.innerHTML = '<p class="article-empty">文章加载失败，请检查 content/posts.json 是否存在且格式正确。</p>';
      });
  }

  function renderArticle() {
    var root = document.getElementById("articleDetail");
    if (!root) return;

    var id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
      root.innerHTML = '<p>缺少文章标识。<a href="index.html#articles">返回文章列表</a></p>';
      return;
    }

    getPosts()
      .then(function (posts) {
        var post = posts.find(function (item) {
          return item.id === id;
        });

        if (!post || post.published === false) {
          root.innerHTML = '<p>文章不存在或尚未发布。<a href="index.html#articles">返回文章列表</a></p>';
          return;
        }

        document.title = post.title + " · 北寂 Endisk";

        var body = window.marked && typeof window.marked.parse === "function"
          ? window.marked.parse(post.body || "")
          : "<pre>" + escapeHTML(post.body || "") + "</pre>";

        var cover = post.cover
          ? '<img class="article-detail-cover" src="' + escapeHTML(post.cover) + '" alt="' + escapeHTML(post.title) + '">'
          : "";

        root.innerHTML =
          '<a class="article-back" href="index.html#articles">← 返回文章列表</a>' +
          "<h1>" + escapeHTML(post.title) + "</h1>" +
          '<div class="article-meta">' + escapeHTML(post.date || "") + "</div>" +
          cover +
          '<div class="article-body">' + body + "</div>";
      })
      .catch(function (error) {
        console.error(error);
        root.innerHTML = '<p>文章加载失败。<a href="index.html#articles">返回文章列表</a></p>';
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderHome();
    renderArticle();
  });
})();
