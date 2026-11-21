export const SelectButtonPreset = {
  colorScheme: {
    dark: {
      root: {
        invalidBorderColor: '#FE1D3B',
      },
    },
  },
  root: {
    borderRadius: '12px',
  },
  css: () => `
    .p-selectbutton {
      background: #1D1D1D;
      border: 1px solid #252527;
      padding: 4px;
      height: 56px;
      gap: 4px;
    }
      
    .p-selectbutton .p-togglebutton {
      background: #1D1D1D;
      width: 100%;
      height: 100%;
      border: 0;
      padding: 0;
      color: #FFFFFF;
      border-radius: 8px;
    }

    .p-togglebutton-label {
      font-size: 14px;
    }

    .p-togglebutton:not(:disabled):not(.p-togglebutton-checked):hover {
      background: #242424 !important;
    }

    .p-togglebutton.p-togglebutton-checked .p-togglebutton-content {
      background: #1D51FE;
      border-color: transparent;
    }
  `,
};
