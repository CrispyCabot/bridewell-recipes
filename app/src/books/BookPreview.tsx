import '@fontsource/caveat/700.css';
import '@fontsource/lora/400.css';
import '@fontsource/lora/400-italic.css';
import '@fontsource/lora/700.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import { BOOK_COLOR_HEX, BOOK_FONT_FAMILIES, HEADING_SIZE_SCALE, splitLines, type BookBorder, type BookColor, type BookFont, type RecipeSummary } from '@br/shared';
import type { CSSProperties } from 'react';

const SAMPLE_INGREDIENTS = ['2 cups flour', '1 cup sugar', '2 eggs', '1 stick butter, softened', '1 tsp vanilla'];

function Frame({ border, color }: { border: BookBorder; color: string }) {
  if (border === 'none') return null;
  if (border === 'corners') {
    const corner = (pos: CSSProperties, sides: CSSProperties): CSSProperties => ({ position: 'absolute', width: '9%', height: '7%', ...pos, ...sides });
    const line = `2px solid ${color}`;
    return (
      <>
        <span style={corner({ top: '4%', left: '4%' }, { borderTop: line, borderLeft: line })} />
        <span style={corner({ top: '4%', right: '4%' }, { borderTop: line, borderRight: line })} />
        <span style={corner({ bottom: '4%', left: '4%' }, { borderBottom: line, borderLeft: line })} />
        <span style={corner({ bottom: '4%', right: '4%' }, { borderBottom: line, borderRight: line })} />
      </>
    );
  }
  const frame: CSSProperties = { position: 'absolute', inset: '4%', border: border === 'double' ? `4px double ${color}` : `1px solid ${color}` };
  return <span style={frame} />;
}

export function BookPreview({ font, border, color, recipe }: { font: BookFont; border: BookBorder; color: BookColor; recipe: RecipeSummary | undefined }) {
  const fonts = BOOK_FONT_FAMILIES[font];
  const accent = BOOK_COLOR_HEX[color];
  const scale = HEADING_SIZE_SCALE[font];
  const ingredients = recipe === undefined ? SAMPLE_INGREDIENTS : splitLines(recipe.ingredients).slice(0, 6);
  const heading = (size: number): CSSProperties => ({ fontFamily: `'${fonts.heading}', serif`, fontWeight: 700, fontSize: `${size * scale}em`, lineHeight: 1.15 });

  return (
    <div className="book-preview" style={{ fontFamily: `'${fonts.body}', serif` }} aria-label="Preview of a recipe page">
      <Frame border={border} color={accent} />
      <div className="book-preview-page">
        <div style={heading(2)}>{recipe?.title ?? 'Grandma’s Sugar Cookies'}</div>
        {(recipe === undefined || recipe.from !== '') && <div className="book-preview-from">From {recipe?.from ?? 'Grandma'}</div>}
        <div style={{ ...heading(1.25), color: accent, marginTop: '0.8em' }}>Ingredients</div>
        <ul>{ingredients.map((line, i) => <li key={i}>{line}</li>)}</ul>
        <div style={{ ...heading(1.25), color: accent, marginTop: '0.6em' }}>Steps</div>
        <ol><li>Heat the oven and get everything out.</li><li>Mix, bake and enjoy together.</li></ol>
      </div>
    </div>
  );
}
