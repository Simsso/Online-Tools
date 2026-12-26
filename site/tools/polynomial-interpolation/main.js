import { mountInterpolation } from '../../assets/js/interpolation-ui.js';
import { latexDocument } from '../../assets/js/interpolation-core.js';
import { compute } from './logic.js';

mountInterpolation({
  root: document.getElementById('interpolation'),
  example: '-1.5 -1.2\n-.2 0\n1 0.5\n5 1\n10 1.2',
  compute: (points) => compute(points, window.math),
  latex: true,
  latexDocument,
});
