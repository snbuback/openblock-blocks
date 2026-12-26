/* eslint-env node */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var root = path.join(__dirname, '..');

function Generator() {
  this.addReservedWords = function() {};
  this.blockToCode = function() {
    return '';
  };
}

var loadRawGenerator = function() {
  var Blockly = {
    Generator: Generator,
    Arduino: {INDENT: '  '},
    INPUT_VALUE: 1
  };
  var context = vm.createContext({
    Blockly: Blockly,
    goog: {
      provide: function() {},
      require: function() {}
    }
  });
  var filename = path.join(root, 'generators', 'python.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename: filename});
  return vm.runInContext('Blockly', context);
};

var loadCompressedGenerator = function() {
  var Blockly = {
    Generator: Generator,
    Arduino: {INDENT: '  '},
    INPUT_VALUE: 1
  };
  var context = vm.createContext({
    require: function() {
      return Blockly;
    },
    console: console
  });
  var filename = path.join(root, 'python_compressed.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename: filename});
  return vm.runInContext('Blockly', context);
};

var makeBlock = function(topStackType) {
  return {
    type: 'control_forever',
    inputList: [],
    outputConnection: null,
    previousConnection: {},
    nextConnection: null,
    getCommentText: function() {
      return null;
    },
    getSurroundParent: function() {
      return null;
    },
    getTopStackBlock: function() {
      return {
        type: topStackType,
        previousConnection: null
      };
    },
    getOutputShape: function() {
      return 0;
    }
  };
};

var source = 'while True:\n  print(1)\n';
var cases = [
  ['event_whenmicropythonbegin', source],
  ['event_whenmicrobitbegin', source],
  ['event_whenflagclicked', '  while True:\n    print(1)\n']
];
var loaders = [
  ['readable generator', loadRawGenerator],
  ['compressed generator', loadCompressedGenerator]
];

for (var i = 0; i < loaders.length; i++) {
  var name = loaders[i][0];
  var Blockly = loaders[i][1]();
  for (var j = 0; j < cases.length; j++) {
    var topStackType = cases[j][0];
    var expected = cases[j][1];
    var actual = Blockly.Python.scrub_(makeBlock(topStackType), source);
    assert.strictEqual(actual, expected, name + ': ' + topStackType);
  }
  console.log(name + ': MicroPython indentation tests passed');
}
