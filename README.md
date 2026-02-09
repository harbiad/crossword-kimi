# Crossword Kimi

An NYT-style crossword puzzle game with English-Arabic translations. Test your vocabulary and language skills!

## Features

- 🧩 **Multiple Grid Sizes**: Choose from 7x7 (Easy), 9x9 (Medium), 11x11 (Hard), or 13x13 (Expert)
- 🌐 **Bilingual Mode**: Play either English to Arabic or Arabic to English
- 📝 **Clue Display**: Organized Across and Down sections with clear formatting
- 🎮 **Game Controls**: 
  - Solve All - Reveal all answers
  - Reveal Word - Show answer for selected word
  - Check - Validate your answers
  - Clear - Reset the grid
- 💾 **Save/Load**: Save your progress and continue later
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🎨 **Modern UI**: Clean, intuitive interface

## Getting Started

### Prerequisites

- Node.js 18+ yarn

### Installation 
- npm or

1. Clone the repository:
```bash
git clone git@github.com:harbiad/crossword-kimi.git
cd crossword-kimi
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## How to Play

1. Select your preferred grid size and game mode from the settings panel
2. Click "New Game" to generate a puzzle
3. Click on a clue to select that word
4. Type letters to fill in the grid
5. Use arrow keys to navigate between letters
6. Click on a selected cell to switch between Across and Down
7. Use the control buttons to check, reveal, or clear answers
8. Save your progress to continue later

## Project Structure

```
crossword-kimi/
├── src/
│   ├── components/
│   │   └── App.tsx          # Main application component
│   ├── hooks/
│   │   ├── useCrossword.ts # Game logic hook
│   │   └── useLocalStorage.ts # Local storage hook
│   ├── utils/
│   │   ├── crosswordGenerator.ts # Backtracking algorithm
│   │   ├── dictionary.ts  # Word filtering utilities
│   │   └── helpers.ts     # Utility functions
│   ├── types/
│   │   └── index.ts        # TypeScript interfaces
│   ├── data/
│   │   └── dict_common_3000.ts # English-Arabic dictionary
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
│   └── vite-env.d.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Dictionary

The game uses a dictionary of approximately 3,000 common English words with Arabic translations. The dictionary structure is:

```typescript
{
  "WORD": [
    { answer: "الترجمة", clue: "Clue text" }
  ]
}
```

## Crossword Generation

The crossword generator uses a backtracking algorithm to:
1. Select random words from the dictionary
2. Place the first word in the center
3. Find intersections with existing words
4. Backtrack if placement fails
5. Continue until grid is filled or max attempts reached

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Acknowledgments

- Dictionary data from common English-Arabic word lists
- Inspired by New York Times Crossword
- Built with React, TypeScript, and Vite
