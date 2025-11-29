# Wix Clone + NocoBase Integration Plan

## Overview
Integrate the Wix Clone visual page builder with NocoBase-inspired features in Activepieces to create a unified no-code platform.

## Current State Analysis

### Wix Clone Strengths
- ✅ **Visual Element Library**: Text, images, buttons, HTML elements, layouts
- ✅ **Advanced Styling**: Fonts, colors, backgrounds, borders, shadows, padding
- ✅ **Layers Panel**: Visual element hierarchy
- ✅ **Animations**: Built-in animation effects
- ✅ **Layout System**: Row/column layouts with nesting
- ✅ **Real-time Preview**: Live preview with responsive modes

### Activepieces + NocoBase Strengths
- ✅ **Collections System**: Dynamic data model
- ✅ **Collection-aware Forms**: Auto-generate forms from collections
- ✅ **Block System**: Extensible block architecture
- ✅ **Schema Components**: JSON-driven UI
- ✅ **Plugin System**: Extensible platform
- ✅ **Type-safe**: TypeScript throughout

## Integration Strategy

### Phase 1: Element Library Integration (High Priority)
**Port Wix elements as blocks in our system**

1. **Text Elements**:
   - Text Block (paragraph)
   - Heading Block (h1-h6)
   - Rich Text Block (with formatting)

2. **Media Elements**:
   - Image Block (with Pexels integration)
   - Video Block
   - Iframe Block

3. **Interactive Elements**:
   - Button Block
   - Link Block
   - Navigation Menu Block

4. **Layout Elements**:
   - Row Block (1, 2, 3, 4 columns)
   - Container Block
   - Section Block

### Phase 2: Styling System (High Priority)
**Add Wix-style styling capabilities**

1. **Typography**:
   - Font family (Google Fonts)
   - Font size, weight, line height
   - Text alignment, decoration

2. **Colors & Backgrounds**:
   - Color picker
   - Gradient generator
   - Background images

3. **Spacing**:
   - Padding controls
   - Margin controls

4. **Borders & Effects**:
   - Border style, width, color
   - Border radius
   - Box shadow

5. **Layout**:
   - Width/height
   - Flexbox alignment
   - Display properties

### Phase 3: Enhanced Editor Features (Medium Priority)
1. **Layers Panel**: Visual element tree
2. **Responsive Preview**: Desktop/Tablet/Mobile modes
3. **Animations**: Animation library integration
4. **Element Nesting**: Support nested elements

### Phase 4: Backend Integration (Medium Priority)
1. **Unified Storage**: Use existing PageDefinitionEntity
2. **API Compatibility**: Ensure backward compatibility
3. **Migration Tools**: Convert Wix pages to new format

## Implementation Plan

### Step 1: Create Visual Element Blocks
- Port text, image, button blocks
- Integrate with existing block system
- Add to block palette

### Step 2: Build Styling Panel
- Create styling components
- Integrate with properties panel
- Store styles in block schema

### Step 3: Add Layers Panel
- Create layers component
- Integrate with selection system
- Add drag-to-reorder

### Step 4: Enhance Preview
- Add responsive modes
- Improve real-time updates

## Technical Decisions

1. **Keep Block Architecture**: Maintain our block-based system
2. **Extend Schema**: Add styling properties to block schema
3. **TypeScript First**: Convert all Wix code to TypeScript
4. **Tailwind CSS**: Use our existing styling system
5. **React Query**: Use existing data fetching patterns

## Next Steps
1. Start with text and image blocks
2. Add basic styling panel
3. Integrate layers panel
4. Test end-to-end
