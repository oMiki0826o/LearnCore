window.MathJax = {
  tex: {
    inlineMath: [
      ['$', '$'],
      ['\\(', '\\)'],
    ],
    displayMath: [
      ['$$', '$$'],
      ['\\[', '\\]'],
    ],
    packages: { '[-]': ['autoload', 'require', 'html'] },
  },
  svg: { fontCache: 'local' },
  options: { enableMenu: false },
  startup: { typeset: false },
};
