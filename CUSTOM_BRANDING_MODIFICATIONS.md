# Custom Branding Modifications

This document tracks all custom modifications made to the Activepieces branding functionality to ensure easy upgrades and maintainability.

## Branch: `feature/branding-image-crop-improvements`

**Base Branch:** `custom-features`

## Files Modified

### 1. Image Crop Dialog Component
**File:** `packages/react-ui/src/features/custom-branding/components/image-crop-dialog.tsx`

**New File** - This is a custom image crop dialog component.

**Key Features:**
- Image loading with proper error handling
- Canvas-based cropping with overlay
- Scale and rotation controls
- Aspect ratio enforcement (3:1 for logos, 1:1 for icons/favicons)
- Large bounding box (98% of available space)
- Max display dimensions: 1200px height × 1600px width

**Configuration:**
- Default aspect ratio for logos: 3:1 (landscape)
- Default aspect ratio for icons/favicons: 1:1 (square)
- Crop area uses 98% of available display space
- Supports scale from 0.1x to 3x
- Rotation from -180° to 180°

### 2. Appearance Section Component
**File:** `packages/react-ui/src/features/custom-branding/components/appearance-section.tsx`

**Changes:**
- Integrated image crop dialog for logo, icon, and favicon uploads
- Set aspect ratios: 3:1 for logos, 1:1 for icons/favicons
- Handles file uploads and triggers crop dialog

**Key Code:**
```typescript
aspectRatio={cropImageType === 'favicon' ? 1 : cropImageType === 'logoIcon' ? 1 : cropImageType === 'logo' ? 3 : undefined}
```

### 3. Platform Sidebar Header
**File:** `packages/react-ui/src/app/components/sidebar/platform/index.tsx`

**Changes:**
- Logo display size: 80px height (`h-20`)
- Width: auto (maintains aspect ratio)
- Centered logo in sidebar header
- Conditional display: logo if available, otherwise site name

**Key Code:**
```typescript
<img
  src={branding.logos.logoIconUrl}
  alt={t('home')}
  className="h-20 w-auto max-w-full object-contain"
/>
```

### 4. App Sidebar Header
**File:** `packages/react-ui/src/app/components/sidebar/sidebar-header.tsx`

**Changes:**
- Conditional display: full logo if available, otherwise site name
- Fallback to site name when logo URL is empty

## Upgrade Strategy

When upgrading Activepieces:

1. **Check for conflicts** in modified files
2. **Preserve custom components:**
   - `image-crop-dialog.tsx` is a new file - should not conflict
3. **Review aspect ratio settings:**
   - Logos: 3:1 landscape ratio
   - Icons/Favicons: 1:1 square ratio
4. **Maintain display sizes:**
   - Sidebar logo: 80px height
   - Crop dialog: 1200px × 1600px max dimensions

## Testing Checklist

- [ ] Logo upload opens crop dialog
- [ ] Crop dialog displays image correctly
- [ ] Landscape crop box appears for logos (3:1 ratio)
- [ ] Square crop box appears for icons/favicons (1:1 ratio)
- [ ] Crop saves correctly
- [ ] Logo displays at 80px height in sidebar
- [ ] Site name shows when no logo is uploaded
- [ ] Scale and rotation controls work
- [ ] Crop boundary is large enough (98% of space)

## Notes

- The crop dialog uses canvas-based rendering for precise cropping
- Images are cropped from the transformed canvas (accounts for scale/rotation)
- Logo aspect ratio is optimized for typical horizontal logo layouts
- Icon and favicon remain square for consistency with platform standards

