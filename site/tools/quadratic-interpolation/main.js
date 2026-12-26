import { mountInterpolation } from '../../assets/js/interpolation-ui.js';
import { latexDocument } from '../../assets/js/interpolation-core.js';
import { compute } from './logic.js';

mountInterpolation({
  root: document.getElementById('interpolation'),
  example: '-1.5 -1.2\n-.2 0\n1 0.1\n5 1\n7 0\n10 1.2',
  compute: (points) => compute(points, window.math),
  note: 'To get the additional information which is required to perform a quadratic interpolation the algorithm considers the first sub-function to be linear.',
  latex: true,
  latexDocument,
});
