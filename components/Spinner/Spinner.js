// InMidia/frontend/components/Spinner/Spinner.js

export default function Spinner(message = 'A carregar...') {
    return `
        <div class="loading-spinner">
            <div class="spinner"></div>
            <span>${message}</span>
        </div>
    `;
}