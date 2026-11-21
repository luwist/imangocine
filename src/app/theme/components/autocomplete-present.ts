export const AutocompletePreset = {
  root: {
    background: '#1D1D1D',
    borderColor: '#252527',
    hoverBorderColor: '#252527',
    borderRadius: '12px',
    color: '#FFFFFF',
    placeholderColor: '#FFFFFF',
    paddingX: '16px',
    paddingY: '18px',
    invalidBorderColor: '#FE1D3B',
  },
  overlay: {
    background: '#1D1D1D',
    borderColor: '#252527',
    borderRadius: '12px',
  },
  list: {
    gap: '8px',
    padding: '8px',
  },
  dropdown: {
    activeBorderColor: '#1D51FE',
    borderColor: '#252527',
    with: '52px',
    hoverBorderColor: '#252527',
    borderRadius: '12px',
  },
  option: {
    borderRadius: '12px',
    padding: '14px',
    focusBackground: '#242424',
    selectedBackground: '#2D385A',
  },
  css: () => `
    .p-autocomplete-dropdown {
      background: #1A1A1A;
    }
      
    .p-autocomplete-dropdown:not(:disabled):hover {
      background: #242424 !important;
      border-color: #252527;
    }

    .p-autocomplete-overlay {
      margin-top: 8px;
      margin-bottom: 8px;
    }
  `,
};
