import tailwindAnimate from 'tailwindcss-animate';

export default {
    content: [
        './index.html',
        './pages/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './app/**/*.{ts,tsx}',
        './src/**/*.{ts,tsx}',
        './node_modules/streamdown/dist/**/*.js'
    ],
    prefix: '',
    theme: {
        extend: {
            colors: {
                border: 'hsl(var(--border))',
                background: '#FFF3E0',
                primary: '#8B5A2B',
                accent: '#4CAF50',
                textMain: '#3E2723',
                textMuted: '#795548',
            },
            fontFamily: {
                pixel: ['"Press Start 2P"', 'monospace'],
                terminal: ['"VT323"', 'monospace'],
            },
            boxShadow: {
                wood: 'inset 0 0 0 2px #5D4037, inset 0 0 0 4px #8B5A2B, 0 4px 0 #5D4037',
                woodHover: 'inset 0 0 0 2px #5D4037, inset 0 0 0 4px #A06835, 0 2px 0 #5D4037',
                woodActive: 'inset 0 0 0 2px #5D4037, inset 0 0 0 4px #764A22, 0 0 0 #5D4037',
                card: '0 4px 0 rgba(93, 64, 55, 0.5)',
            }
        }
    },
    plugins: [tailwindAnimate]
};
