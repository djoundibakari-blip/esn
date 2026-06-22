// js/post.js

document.addEventListener('DOMContentLoaded', () => {
    fetchPosts();
    const createPostForm = document.getElementById('create-post-form');
    if (createPostForm) {
        createPostForm.addEventListener('submit', createPost);
    }
});

async function fetchPosts() {
    try {
        const response = await fetchAPI('/api/posts', 'GET');
        
        // CORRECTION : L'API Spring Boot renvoie directement un array
        const posts = Array.isArray(response) ? response : [];
        
        renderPosts(posts);
    } catch (error) {
        console.error("Impossible de charger les posts.", error);
    }
}

function renderPosts(posts) {
    const feedContainer = document.getElementById('posts-container');
    if (!feedContainer) return;

    feedContainer.innerHTML = ''; 

    // Sécurité au cas où la liste est vide
    if (!posts || !Array.isArray(posts)) return;

    posts.forEach(post => {
        // CORRECTION : L'API Spring Boot utilise post.imageUrl
        const imageHTML = post.imageUrl
    ? `<img src="${post.imageUrl}" alt="Image du post" class="post-image">`
    : '';

        // CORRECTION : L'API Spring Boot utilise post.user.username
        const authorName = post.user ? post.user.username : "Utilisateur";

        const postHTML = `
            <div class="card" id="post-${post.id}">
                <div class="card-padding">
                    <div class="post-header">
                        <img src="https://ui-avatars.com/api/?name=${authorName}&background=5e262c&color=fff" class="avatar-medium">
                        <div>
                            <span class="post-author-name">${authorName}</span>
                            <span class="post-time">Récemment</span>
                        </div>
                    </div>
                    <div class="post-content">
                        <p>${post.content}</p>
                    </div>
                </div>
                ${imageHTML}
                <div class="post-actions">
                    <button class="action-btn ${post.is_liked_by_me ? 'liked' : ''}" onclick="toggleLike(${post.id}, this)">
                        <span class="icon">👍</span> J'aime (${post.likes_count || 0})
                    </button>
                    <button class="action-btn"><span class="icon">💬</span> Commenter (${post.comments ? post.comments.length : 0})</button>
                </div>
            </div>
        `;
        feedContainer.insertAdjacentHTML('beforeend', postHTML);
    });
}

async function createPost(event) {
    event.preventDefault(); 

    const contentInput = document.getElementById('post-content-input');

    if (!contentInput.value.trim()) {
        alert("Votre post ne peut pas être vide.");
        return;
    }

    try {
        // CORRECTION : L'API Spring Boot attend du JSON, pas FormData
        await fetchAPI('/api/posts', 'POST', {
            content: contentInput.value
        });
        
        // On vide le champ après la réussite
        contentInput.value = '';
        
        // On recharge la liste
        fetchPosts();
    } catch (error) {
        alert("Erreur lors de la publication : " + error.message);
    }
}

// Toggle like (backend Spring : POST /api/posts/{id}/like)
async function toggleLike(postId, btnElement) {
    try {
        const response = await fetchAPI(`/api/posts/${postId}/like`, 'POST');
        const count = response.likesCount ?? response.likes_count ?? 0;
        if (response.liked) {
            btnElement.classList.add('liked');
        } else {
            btnElement.classList.remove('liked');
        }
        btnElement.innerHTML = `<span class="icon">👍</span> J'aime (${count})`;
    } catch (error) {
        console.error("Erreur avec le like", error);
    }
}