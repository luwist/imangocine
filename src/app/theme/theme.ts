import { definePreset, palette } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';
import {
  AutocompletePreset,
  BreadcrumbPreset,
  ButtonPreset,
  DataTablePreset,
  DrawerPreset,
  InputNumberPreset,
  InputTextPreset,
  SelectButtonPreset,
  SelectPreset,
  TextareaPreset,
  ToastPreset,
  ToggleSwitchPreset,
} from './components';

export const CustomPresent = definePreset(Aura, {
  semantic: {
    primary: palette('#1D51FE'),
  },
  components: {
    button: ButtonPreset,
    breadcrumb: BreadcrumbPreset,
    drawer: DrawerPreset,
    inputnumber: InputNumberPreset,
    inputtext: InputTextPreset,
    datatable: DataTablePreset,
    textarea: TextareaPreset,
    selectbutton: SelectButtonPreset,
    select: SelectPreset,
    toast: ToastPreset,
    autocomplete: AutocompletePreset,
    toggleswitch: ToggleSwitchPreset,
  },
});
