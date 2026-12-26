import { mountInterpolation } from '../../assets/js/interpolation-ui.js';
import { latexDocument } from '../../assets/js/interpolation-core.js';
import { compute, BOUNDARIES } from './logic.js';

mountInterpolation({
  root: document.getElementById('interpolation'),
  example: '-1.5 -1.2\n-.2 0\n1 0.5\n5 1\n10 1.2\n15 2\n20 1',
  compute: (points, boundary) => compute(points, boundary, window.math),
  option: { id: 'boundary-input', label: 'Boundary condition', choices: BOUNDARIES },
  note: 'By default, the algorithm calculates a "natural" spline. Details about the mathematical background of this tool and boundary conditions can be found <a target="_blank" rel="noopener" href="https://timodenk.com/blog/cubic-spline-interpolation/">here</a>.',
  latex: true,
  latexDocument,
});
