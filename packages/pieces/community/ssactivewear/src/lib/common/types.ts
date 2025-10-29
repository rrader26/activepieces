import { Static, Type } from '@sinclair/typebox';

export const SSActiveWearAuth = Type.Object({
  apiKey: Type.String({
    displayName: 'API Key',
    description: 'Your SSActiveWear API key',
    required: true,
  }),
  accountNumber: Type.String({
    displayName: 'Account Number',
    description: 'Your SSActiveWear account number',
    required: true,
  }),
});

export type SSActiveWearAuth = Static<typeof SSActiveWearAuth>;

export interface SSActiveWearProduct {
  sku: string;
  gtin: string;
  skuID_Master: number;
  yourSku: string;
  styleID: number;
  brandName: string;
  styleName: string;
  colorName: string;
  colorCode: string;
  colorPriceCodeName: string;
  colorGroup: string;
  colorGroupName: string;
  colorFamilyID: string;
  colorFamily: string;
  colorSwatchImage: string;
  colorSwatchTextColor: string;
  colorFrontImage: string;
  colorSideImage: string;
  colorBackImage: string;
  colorDirectSideImage: string;
  colorOnModelFrontImage: string;
  colorOnModelSideImage: string;
  colorOnModelBackImage: string;
  color1: string;
  color2: string;
  sizeName: string;
  sizeCode: string;
  sizeOrder: string;
  sizePriceCodeName: string;
  caseQty: number;
  unitWeight: number;
  mapPrice: number;
  piecePrice: number;
  dozenPrice: number;
  casePrice: number;
  salePrice: number;
  customerPrice: number;
  saleExpiration: string;
  noeRetailing: boolean;
  caseWeight: number;
  caseWidth: number;
  caseLength: number;
  caseHeight: number;
  PolyPackQty: string;
  qty: number;
  countryOfOrigin: string;
  warehouses: SSActiveWearWarehouse[];
}

export interface SSActiveWearWarehouse {
  warehouseAbbr: string;
  skuID: number;
  qty: number;
  closeout: boolean;
  dropship: boolean;
  excludeFreeFreight: boolean;
  fullCaseOnly: boolean;
  returnable: boolean;
}

// Note: SSActiveWear API returns arrays directly, not paginated responses

export interface SSActiveWearCategory {
  categoryID: number;
  name: string;
  image: string;
}

export interface SSActiveWearStyle {
  styleID: number;
  partNumber: string;
  brandName: string;
  styleName: string;
  title: string;
  description: string;
  baseCategory: string;
  categories: string;
  catalogPageNumber: string;
  newStyle: boolean;
  comparableGroup: number;
  companionGroup: number;
  brandImage: string;
  styleImage: string;
  sustainableStyle: boolean;
}

export interface SSActiveWearBrand {
  brandID: number;
  name: string;
  image: string;
  noeRetailing: boolean;
}

export interface SSActiveWearInventory {
  sku: string;
  gtin: string;
  yourSku: string;
  styleID: number;
  warehouses: SSActiveWearWarehouse[];
}
