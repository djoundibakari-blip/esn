// js/messaging.js

document.addEventListener('DOMContentLoaded', () => {
    // Charger la conversation par défaut au démarrage
    loadConversation('Alice Durand');

    // Écouter le bouton Envoyer
    document.getElementById('send-btn').addEventListener('click', sendMessage);
    
    // Permettre l'envoi avec la touche Entrée
    document.getElementById('chat-input').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') sendMessage();
    });
});

// Gérer le clic sur les conversations à gauche
function changeChat(name, element) {
    // Changer le style "actif"
    document.querySelectorAll('.conversation-item').forEach(item => item.classList.remove('active'));
    element.classList.add('active');
    
    // Changer le titre et charger les messages
    document.getElementById('chat-header-name').innerText = name;
    loadConversation(name);
}

// Charger l'historique depuis le navigateur
function loadConversation(contactName) {
    const chatContainer = document.getElementById('chat-messages-container');
    chatContainer.innerHTML = ''; // On vide

    // On récupère les messages sauvegardés pour ce contact précis (ou un tableau vide)
    const history = JSON.parse(localStorage.getItem(`chat_${contactName}`)) || [];

    // On génère le HTML pour chaque message
    history.forEach(msg => {
        const align = msg.fromMe ? 'right' : 'left';
        const bg = msg.fromMe ? 'var(--primary-color)' : 'white';
        const color = msg.fromMe ? 'white' : 'black';
        const border = msg.fromMe ? 'none' : '1px solid var(--border-color)';
        const radius = msg.fromMe ? '15px 15px 0 15px' : '15px 15px 15px 0';

        chatContainer.insertAdjacentHTML('beforeend', `
            <div style="text-align: ${align}; margin-bottom: 15px;">
                <span style="background: ${bg}; color: ${color}; padding: 10px 15px; border-radius: ${radius}; border: ${border}; display: inline-block; font-size: 0.9rem;">
                    ${msg.text}
                </span>
            </div>
        `);
    });

    // Scroller tout en bas
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Envoyer et sauvegarder un message
function sendMessage() {
    const input = document.getElementById('chat-input');
    const messageText = input.value.trim();
    const currentContact = document.getElementById('chat-header-name').innerText;

    if (messageText === "") return;

    // 1. Récupérer l'historique actuel
    const history = JSON.parse(localStorage.getItem(`chat_${currentContact}`)) || [];
    
    // 2. Ajouter le nouveau message
    history.push({ text: messageText, fromMe: true });
    
    // 3. Sauvegarder dans le navigateur
    localStorage.setItem(`chat_${currentContact}`, JSON.stringify(history));

    // 4. Recharger l'affichage et vider l'input
    loadConversation(currentContact);
    input.value = '';
}