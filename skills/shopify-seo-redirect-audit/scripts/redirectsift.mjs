#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/papaparse/papaparse.js
var require_papaparse = __commonJS({
  "node_modules/papaparse/papaparse.js"(exports, module) {
    /* @license
    Papa Parse
    v5.7.1
    https://github.com/mholt/PapaParse
    License: MIT
    */
    (function(root2, factory) {
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof module === "object" && typeof exports !== "undefined") {
        module.exports = factory();
      } else {
        root2.Papa = factory();
      }
    })(exports, function moduleFactory() {
      "use strict";
      var global = (function() {
        if (typeof self !== "undefined") {
          return self;
        }
        if (typeof window !== "undefined") {
          return window;
        }
        if (typeof global !== "undefined") {
          return global;
        }
        return {};
      })();
      function getWorkerBlob() {
        var URL2 = global.URL || global.webkitURL || null;
        var code = moduleFactory.toString();
        return Papa4.BLOB_URL || (Papa4.BLOB_URL = URL2.createObjectURL(new Blob(["var global = (function() { if (typeof self !== 'undefined') { return self; } if (typeof window !== 'undefined') { return window; } if (typeof global !== 'undefined') { return global; } return {}; })(); global.IS_PAPA_WORKER=true; ", "(", code, ")();"], { type: "text/javascript" })));
      }
      var IS_WORKER = !global.document && !!global.postMessage, IS_PAPA_WORKER = global.IS_PAPA_WORKER || false;
      var workers = {}, workerIdCounter = 0;
      var Papa4 = {};
      Papa4.parse = CsvToJson;
      Papa4.unparse = JsonToCsv;
      Papa4.RECORD_SEP = String.fromCharCode(30);
      Papa4.UNIT_SEP = String.fromCharCode(31);
      Papa4.BYTE_ORDER_MARK = "\uFEFF";
      Papa4.BAD_DELIMITERS = ["\r", "\n", '"', Papa4.BYTE_ORDER_MARK];
      Papa4.WORKERS_SUPPORTED = !IS_WORKER && !!global.Worker;
      Papa4.NODE_STREAM_INPUT = 1;
      Papa4.LocalChunkSize = 1024 * 1024 * 10;
      Papa4.RemoteChunkSize = 1024 * 1024 * 5;
      Papa4.DefaultDelimiter = ",";
      Papa4.Parser = Parser;
      Papa4.ParserHandle = ParserHandle;
      Papa4.NetworkStreamer = NetworkStreamer;
      Papa4.FileStreamer = FileStreamer;
      Papa4.StringStreamer = StringStreamer;
      Papa4.ReadableStreamStreamer = ReadableStreamStreamer;
      if (typeof PAPA_BROWSER_CONTEXT === "undefined") {
        Papa4.DuplexStreamStreamer = DuplexStreamStreamer;
      }
      if (IS_PAPA_WORKER) {
        global.onmessage = workerThreadReceivedMessage;
      }
      function stripBom(string) {
        if (string.charCodeAt(0) === 65279) {
          return string.slice(1);
        }
        return string;
      }
      function CsvToJson(_input, _config) {
        _config = _config || {};
        var dynamicTyping = _config.dynamicTyping || false;
        if (isFunction(dynamicTyping)) {
          _config.dynamicTypingFunction = dynamicTyping;
          dynamicTyping = {};
        }
        _config.dynamicTyping = dynamicTyping;
        _config.transform = isFunction(_config.transform) ? _config.transform : false;
        if (_config.downloadTimeout !== void 0) {
          var downloadTimeout = parseInt(_config.downloadTimeout);
          if (isNaN(downloadTimeout)) {
            throw new Error("Config downloadTimeout value (" + _config.downloadTimeout + ") not parsable by parseInt(val).");
          }
          _config.downloadTimeout = downloadTimeout;
        }
        if (_config.worker && Papa4.WORKERS_SUPPORTED) {
          var w = newWorker();
          w.userStep = _config.step;
          w.userChunk = _config.chunk;
          w.userComplete = _config.complete;
          w.userError = _config.error;
          _config.step = isFunction(_config.step);
          _config.chunk = isFunction(_config.chunk);
          _config.complete = isFunction(_config.complete);
          _config.error = isFunction(_config.error);
          delete _config.worker;
          w.postMessage({
            input: _input,
            config: _config,
            workerId: w.id
          });
          return;
        }
        var streamer = null;
        if (_input === Papa4.NODE_STREAM_INPUT && typeof PAPA_BROWSER_CONTEXT === "undefined") {
          streamer = new DuplexStreamStreamer(_config);
          return streamer.getStream();
        } else if (typeof _input === "string") {
          _input = stripBom(_input);
          if (_config.download)
            streamer = new NetworkStreamer(_config);
          else
            streamer = new StringStreamer(_config);
        } else if (_input.readable === true && isFunction(_input.read) && isFunction(_input.on)) {
          streamer = new ReadableStreamStreamer(_config);
        } else if (global.File && _input instanceof File || _input instanceof Object)
          streamer = new FileStreamer(_config);
        return streamer.stream(_input);
      }
      function JsonToCsv(_input, _config) {
        var _quotes = false;
        var _writeHeader = true;
        var _delimiter = ",";
        var _newline = "\r\n";
        var _quoteChar = '"';
        var _escapedQuote = _quoteChar + _quoteChar;
        var _skipEmptyLines = false;
        var _columns = null;
        var _escapeFormulae = false;
        unpackConfig();
        var quoteCharRegex = new RegExp(escapeRegExp(_quoteChar), "g");
        if (typeof _input === "string")
          _input = JSON.parse(_input);
        if (Array.isArray(_input)) {
          if (!_input.length)
            return serialize(_columns, _input, _skipEmptyLines);
          else if (Array.isArray(_input[0]))
            return serialize(null, _input, _skipEmptyLines);
          else if (typeof _input[0] === "object")
            return serialize(_columns || Object.keys(_input[0]), _input, _skipEmptyLines);
        } else if (typeof _input === "object") {
          if (typeof _input.data === "string")
            _input.data = JSON.parse(_input.data);
          if (Array.isArray(_input.data)) {
            if (!_input.fields)
              _input.fields = _input.meta && _input.meta.fields || _columns;
            if (!_input.fields)
              _input.fields = Array.isArray(_input.data[0]) ? _input.fields : typeof _input.data[0] === "object" ? Object.keys(_input.data[0]) : [];
            if (!Array.isArray(_input.data[0]) && typeof _input.data[0] !== "object")
              _input.data = [_input.data];
          }
          return serialize(_input.fields || [], _input.data || [], _skipEmptyLines);
        }
        throw new Error("Unable to serialize unrecognized input");
        function unpackConfig() {
          if (typeof _config !== "object")
            return;
          if (typeof _config.delimiter === "string" && !Papa4.BAD_DELIMITERS.filter(function(value) {
            return _config.delimiter.indexOf(value) !== -1;
          }).length) {
            _delimiter = _config.delimiter;
          }
          if (typeof _config.quotes === "boolean" || typeof _config.quotes === "function" || Array.isArray(_config.quotes))
            _quotes = _config.quotes;
          if (typeof _config.skipEmptyLines === "boolean" || typeof _config.skipEmptyLines === "string")
            _skipEmptyLines = _config.skipEmptyLines;
          if (typeof _config.newline === "string")
            _newline = _config.newline;
          if (typeof _config.quoteChar === "string") {
            _quoteChar = _config.quoteChar;
            _escapedQuote = _quoteChar + _quoteChar;
          }
          if (typeof _config.header === "boolean")
            _writeHeader = _config.header;
          if (Array.isArray(_config.columns)) {
            if (_config.columns.length === 0) throw new Error("Option columns is empty");
            _columns = _config.columns;
          }
          if (_config.escapeChar !== void 0) {
            _escapedQuote = _config.escapeChar + _quoteChar;
          }
          if (_config.escapeFormulae instanceof RegExp) {
            _escapeFormulae = _config.escapeFormulae;
          } else if (typeof _config.escapeFormulae === "boolean" && _config.escapeFormulae) {
            _escapeFormulae = /^[=+\-@\t\r].*$/;
          }
        }
        function serialize(fields, data, skipEmptyLines) {
          var csv = "";
          if (typeof fields === "string")
            fields = JSON.parse(fields);
          if (typeof data === "string")
            data = JSON.parse(data);
          var hasHeader = Array.isArray(fields) && fields.length > 0;
          var dataKeyedByField = !Array.isArray(data[0]);
          if (hasHeader && _writeHeader) {
            for (var i = 0; i < fields.length; i++) {
              if (i > 0)
                csv += _delimiter;
              csv += safe(fields[i], i);
            }
            if (data.length > 0)
              csv += _newline;
          }
          for (var row = 0; row < data.length; row++) {
            var maxCol = hasHeader ? fields.length : data[row].length;
            var emptyLine = false;
            var nullLine = hasHeader ? Object.keys(data[row]).length === 0 : data[row].length === 0;
            if (skipEmptyLines && !hasHeader) {
              emptyLine = skipEmptyLines === "greedy" ? data[row].join("").trim() === "" : data[row].length === 1 && (data[row][0] === null || data[row][0] === void 0 || data[row][0].length === 0);
            }
            if (skipEmptyLines === "greedy" && hasHeader) {
              var line = [];
              for (var c = 0; c < maxCol; c++) {
                var cx = dataKeyedByField ? fields[c] : c;
                line.push(data[row][cx]);
              }
              emptyLine = line.join("").trim() === "";
            }
            if (!emptyLine) {
              for (var col = 0; col < maxCol; col++) {
                if (col > 0 && !nullLine)
                  csv += _delimiter;
                var colIdx = hasHeader && dataKeyedByField ? fields[col] : col;
                csv += safe(data[row][colIdx], col);
              }
              if (row < data.length - 1 && (!skipEmptyLines || maxCol > 0 && !nullLine)) {
                csv += _newline;
              }
            }
          }
          return csv;
        }
        function safe(str, col) {
          if (typeof str === "undefined" || str === null)
            return "";
          if (str.constructor === Date) {
            if (isNaN(str.getTime()))
              return "";
            return str.toISOString();
          }
          var needsQuotes = false;
          var strValue = str.toString();
          if (_escapeFormulae && typeof str !== "number" && typeof str !== "bigint" && typeof str !== "boolean" && _escapeFormulae.test(strValue)) {
            strValue = "'" + strValue;
            str = strValue;
            needsQuotes = true;
          }
          var escapedQuoteStr = strValue.replace(quoteCharRegex, _escapedQuote);
          needsQuotes = needsQuotes || _quotes === true || typeof _quotes === "function" && _quotes(str, col) || Array.isArray(_quotes) && _quotes[col] || hasAny(escapedQuoteStr, Papa4.BAD_DELIMITERS) || escapedQuoteStr.indexOf(_delimiter) > -1 || strValue.indexOf(_quoteChar) > -1 || escapedQuoteStr.charAt(0) === " " || escapedQuoteStr.charAt(escapedQuoteStr.length - 1) === " ";
          return needsQuotes ? _quoteChar + escapedQuoteStr + _quoteChar : escapedQuoteStr;
        }
        function hasAny(str, substrings) {
          for (var i = 0; i < substrings.length; i++)
            if (str.indexOf(substrings[i]) > -1)
              return true;
          return false;
        }
      }
      function ChunkStreamer(config) {
        this._handle = null;
        this._finished = false;
        this._completed = false;
        this._halted = false;
        this._input = null;
        this._baseIndex = 0;
        this._partialLine = "";
        this._rowCount = 0;
        this._start = 0;
        this._nextChunk = null;
        this.isFirstChunk = true;
        this._completeResults = {
          data: [],
          errors: [],
          meta: {}
        };
        replaceConfig.call(this, config);
        this.parseChunk = function(chunk, isFakeChunk) {
          const skipFirstNLines = parseInt(this._config.skipFirstNLines) || 0;
          if (this.isFirstChunk && skipFirstNLines > 0) {
            let _newline = this._config.newline;
            if (!_newline) {
              const quoteChar = this._config.quoteChar || '"';
              _newline = this._handle.guessLineEndings(chunk, quoteChar);
            }
            const splitChunk = chunk.split(_newline);
            chunk = [...splitChunk.slice(skipFirstNLines)].join(_newline);
          }
          if (this.isFirstChunk && isFunction(this._config.beforeFirstChunk)) {
            var modifiedChunk = this._config.beforeFirstChunk(chunk);
            if (modifiedChunk !== void 0)
              chunk = modifiedChunk;
          }
          this.isFirstChunk = false;
          this._halted = false;
          var aggregate = this._partialLine + chunk;
          this._partialLine = "";
          var results = this._handle.parse(aggregate, this._baseIndex, !this._finished);
          if (this._handle.paused() || this._handle.aborted()) {
            this._halted = true;
            return;
          }
          var lastIndex = results.meta.cursor;
          if (!this._finished) {
            this._partialLine = aggregate.substring(lastIndex - this._baseIndex);
            this._baseIndex = lastIndex;
          }
          if (results && results.data)
            this._rowCount += results.data.length;
          var finishedIncludingPreview = this._finished || this._config.preview && this._rowCount >= this._config.preview;
          if (IS_PAPA_WORKER) {
            global.postMessage({
              results,
              workerId: Papa4.WORKER_ID,
              finished: finishedIncludingPreview
            });
          } else if (isFunction(this._config.chunk) && !isFakeChunk) {
            this._config.chunk(results, this._handle);
            if (this._handle.paused() || this._handle.aborted()) {
              this._halted = true;
              return;
            }
            results = void 0;
            this._completeResults = void 0;
          }
          if (!this._config.step && !this._config.chunk) {
            this._completeResults.data = this._completeResults.data.concat(results.data);
            this._completeResults.errors = this._completeResults.errors.concat(results.errors);
            this._completeResults.meta = results.meta;
          }
          if (!this._completed && finishedIncludingPreview && isFunction(this._config.complete) && (!results || !results.meta.aborted)) {
            this._config.complete(this._completeResults, this._input);
            this._completed = true;
          }
          if (!finishedIncludingPreview && (!results || !results.meta.paused))
            this._nextChunk();
          return results;
        };
        this._sendError = function(error2) {
          if (isFunction(this._config.error))
            this._config.error(error2);
          else if (IS_PAPA_WORKER && this._config.error) {
            global.postMessage({
              workerId: Papa4.WORKER_ID,
              error: error2,
              finished: false
            });
          }
        };
        function replaceConfig(config2) {
          var configCopy = copy(config2);
          configCopy.chunkSize = parseInt(configCopy.chunkSize);
          if (!config2.step && !config2.chunk)
            configCopy.chunkSize = null;
          this._handle = new ParserHandle(configCopy);
          this._handle.streamer = this;
          this._config = configCopy;
        }
      }
      function NetworkStreamer(config) {
        config = config || {};
        if (!config.chunkSize)
          config.chunkSize = Papa4.RemoteChunkSize;
        ChunkStreamer.call(this, config);
        var xhr;
        if (IS_WORKER) {
          this._nextChunk = function() {
            this._readChunk();
            this._chunkLoaded();
          };
        } else {
          this._nextChunk = function() {
            this._readChunk();
          };
        }
        this.stream = function(url) {
          this._input = url;
          this._nextChunk();
        };
        this._readChunk = function() {
          if (this._finished) {
            this._chunkLoaded();
            return;
          }
          xhr = new XMLHttpRequest();
          if (this._config.withCredentials) {
            xhr.withCredentials = this._config.withCredentials;
          }
          if (!IS_WORKER) {
            xhr.onload = bindFunction(this._chunkLoaded, this);
            xhr.onerror = bindFunction(this._chunkError, this);
          }
          xhr.ontimeout = bindFunction(this._chunkTimeout, this);
          xhr.open(this._config.downloadRequestBody ? "POST" : "GET", this._input, !IS_WORKER);
          if (this._config.downloadTimeout && !IS_WORKER) {
            xhr.timeout = this._config.downloadTimeout;
          }
          if (this._config.downloadRequestHeaders) {
            var headers = this._config.downloadRequestHeaders;
            for (var headerName in headers) {
              xhr.setRequestHeader(headerName, headers[headerName]);
            }
          }
          if (this._config.chunkSize) {
            var end = this._start + this._config.chunkSize - 1;
            xhr.setRequestHeader("Range", "bytes=" + this._start + "-" + end);
          }
          try {
            xhr.send(this._config.downloadRequestBody);
          } catch (err) {
            this._chunkError(err.message);
          }
          if (IS_WORKER && xhr.status === 0)
            this._chunkError();
        };
        this._chunkLoaded = function() {
          if (xhr.readyState !== 4)
            return;
          if (xhr.status < 200 || xhr.status >= 400) {
            this._chunkError();
            return;
          }
          this._start += this._config.chunkSize ? this._config.chunkSize : xhr.responseText.length;
          this._finished = !this._config.chunkSize || this._start >= getFileSize(xhr);
          this.parseChunk(xhr.responseText);
        };
        this._chunkError = function(errorMessage) {
          var errorText = xhr.statusText || errorMessage;
          this._sendError(new Error(errorText));
        };
        this._chunkTimeout = function() {
          this._chunkError("Request timed out after " + this._config.downloadTimeout + "ms");
        };
        function getFileSize(xhr2) {
          var contentRange = xhr2.getResponseHeader("Content-Range");
          if (contentRange === null) {
            return -1;
          }
          return parseInt(contentRange.substring(contentRange.lastIndexOf("/") + 1));
        }
      }
      NetworkStreamer.prototype = Object.create(ChunkStreamer.prototype);
      NetworkStreamer.prototype.constructor = NetworkStreamer;
      function FileStreamer(config) {
        config = config || {};
        if (!config.chunkSize)
          config.chunkSize = Papa4.LocalChunkSize;
        ChunkStreamer.call(this, config);
        var reader, slice;
        var usingAsyncReader = typeof FileReader !== "undefined";
        this.stream = function(file) {
          this._input = file;
          slice = file.slice || file.webkitSlice || file.mozSlice;
          if (usingAsyncReader) {
            reader = new FileReader();
            reader.onload = bindFunction(this._chunkLoaded, this);
            reader.onerror = bindFunction(this._chunkError, this);
          } else
            reader = new FileReaderSync();
          this._nextChunk();
        };
        this._nextChunk = function() {
          if (!this._finished && (!this._config.preview || this._rowCount < this._config.preview))
            this._readChunk();
        };
        this._readChunk = function() {
          var input = this._input;
          if (this._config.chunkSize) {
            var end = Math.min(this._start + this._config.chunkSize, this._input.size);
            input = slice.call(input, this._start, end);
          }
          var txt = reader.readAsText(input, this._config.encoding);
          if (!usingAsyncReader)
            this._chunkLoaded({ target: { result: txt } });
        };
        this._chunkLoaded = function(event) {
          this._start += this._config.chunkSize;
          this._finished = !this._config.chunkSize || this._start >= this._input.size;
          this.parseChunk(event.target.result);
        };
        this._chunkError = function() {
          this._sendError(reader.error);
        };
      }
      FileStreamer.prototype = Object.create(ChunkStreamer.prototype);
      FileStreamer.prototype.constructor = FileStreamer;
      function StringStreamer(config) {
        config = config || {};
        ChunkStreamer.call(this, config);
        var remaining;
        this.stream = function(s) {
          remaining = s;
          return this._nextChunk();
        };
        this._nextChunk = function() {
          if (this._finished) return;
          var size = this._config.chunkSize;
          var chunk;
          if (size) {
            chunk = remaining.substring(0, size);
            remaining = remaining.substring(size);
          } else {
            chunk = remaining;
            remaining = "";
          }
          this._finished = !remaining;
          return this.parseChunk(chunk);
        };
      }
      StringStreamer.prototype = Object.create(StringStreamer.prototype);
      StringStreamer.prototype.constructor = StringStreamer;
      function ReadableStreamStreamer(config) {
        config = config || {};
        ChunkStreamer.call(this, config);
        var queue = [];
        var parseOnData = true;
        var streamHasEnded = false;
        this.pause = function() {
          ChunkStreamer.prototype.pause.apply(this, arguments);
          this._input.pause();
        };
        this.resume = function() {
          ChunkStreamer.prototype.resume.apply(this, arguments);
          this._input.resume();
        };
        this.stream = function(stream) {
          this._input = stream;
          this._input.on("data", this._streamData);
          this._input.on("end", this._streamEnd);
          this._input.on("error", this._streamError);
        };
        this._checkIsFinished = function() {
          if (streamHasEnded && queue.length === 1) {
            this._finished = true;
          }
        };
        this._nextChunk = function() {
          this._checkIsFinished();
          if (queue.length) {
            this.parseChunk(queue.shift());
          } else {
            parseOnData = true;
          }
        };
        this._streamData = bindFunction(function(chunk) {
          try {
            queue.push(typeof chunk === "string" ? chunk : chunk.toString(this._config.encoding));
            if (parseOnData) {
              parseOnData = false;
              this._checkIsFinished();
              this.parseChunk(queue.shift());
            }
          } catch (error2) {
            this._streamError(error2);
          }
        }, this);
        this._streamError = bindFunction(function(error2) {
          this._streamCleanUp();
          this._sendError(error2);
        }, this);
        this._streamEnd = bindFunction(function() {
          this._streamCleanUp();
          streamHasEnded = true;
          this._streamData("");
        }, this);
        this._streamCleanUp = bindFunction(function() {
          this._input.removeListener("data", this._streamData);
          this._input.removeListener("end", this._streamEnd);
          this._input.removeListener("error", this._streamError);
        }, this);
      }
      ReadableStreamStreamer.prototype = Object.create(ChunkStreamer.prototype);
      ReadableStreamStreamer.prototype.constructor = ReadableStreamStreamer;
      function DuplexStreamStreamer(_config) {
        var Duplex = __require("stream").Duplex;
        var config = copy(_config);
        var parseOnWrite = true;
        var writeStreamHasFinished = false;
        var parseCallbackQueue = [];
        var stream = null;
        this._onCsvData = function(results) {
          var data = results.data;
          if (!stream.push(data) && !this._handle.paused()) {
            this._handle.pause();
          }
        };
        this._onCsvComplete = function() {
          stream.push(null);
        };
        config.step = bindFunction(this._onCsvData, this);
        config.complete = bindFunction(this._onCsvComplete, this);
        ChunkStreamer.call(this, config);
        this._nextChunk = function() {
          if (writeStreamHasFinished && parseCallbackQueue.length === 1) {
            this._finished = true;
          }
          if (parseCallbackQueue.length) {
            parseCallbackQueue.shift()();
          } else {
            parseOnWrite = true;
          }
        };
        this._addToParseQueue = function(chunk, callback) {
          parseCallbackQueue.push(bindFunction(function() {
            this.parseChunk(typeof chunk === "string" ? chunk : chunk.toString(config.encoding));
            if (isFunction(callback)) {
              return callback();
            }
          }, this));
          if (parseOnWrite) {
            parseOnWrite = false;
            this._nextChunk();
          }
        };
        this._onRead = function() {
          if (this._handle.paused()) {
            this._handle.resume();
          }
        };
        this._onWrite = function(chunk, encoding, callback) {
          this._addToParseQueue(chunk, callback);
        };
        this._onWriteComplete = function() {
          writeStreamHasFinished = true;
          this._addToParseQueue("");
        };
        this.getStream = function() {
          return stream;
        };
        stream = new Duplex({
          readableObjectMode: true,
          decodeStrings: false,
          read: bindFunction(this._onRead, this),
          write: bindFunction(this._onWrite, this)
        });
        stream.once("finish", bindFunction(this._onWriteComplete, this));
      }
      if (typeof PAPA_BROWSER_CONTEXT === "undefined") {
        DuplexStreamStreamer.prototype = Object.create(ChunkStreamer.prototype);
        DuplexStreamStreamer.prototype.constructor = DuplexStreamStreamer;
      }
      function ParserHandle(_config) {
        var MAX_FLOAT = Math.pow(2, 53);
        var MIN_FLOAT = -MAX_FLOAT;
        var FLOAT = /^\s*-?(\d+\.?|\.\d+|\d+\.\d+)([eE][-+]?\d+)?\s*$/;
        var ISO_DATE = /^((\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z)))$/;
        var self2 = this;
        var _stepCounter = 0;
        var _rowCounter = 0;
        var _input;
        var _parser;
        var _paused = false;
        var _aborted = false;
        var _delimiterError;
        var _fields = [];
        var _results = {
          // The last results returned from the parser
          data: [],
          errors: [],
          meta: {}
        };
        if (isFunction(_config.step)) {
          var userStep = _config.step;
          _config.step = function(results) {
            _results = results;
            if (needsHeaderRow())
              processResults();
            else {
              processResults();
              if (_results.data.length === 0)
                return;
              _stepCounter += results.data.length;
              if (_config.preview && _stepCounter > _config.preview)
                _parser.abort();
              else {
                _results.data = _results.data[0];
                userStep(_results, self2);
              }
            }
          };
        }
        this.parse = function(input, baseIndex, ignoreLastRow) {
          var quoteChar = _config.quoteChar || '"';
          if (!_config.newline)
            _config.newline = this.guessLineEndings(input, quoteChar);
          _delimiterError = false;
          if (!_config.delimiter) {
            var delimGuess = guessDelimiter(input, _config.newline, _config.skipEmptyLines, _config.comments, _config.delimitersToGuess);
            if (delimGuess.successful)
              _config.delimiter = delimGuess.bestDelimiter;
            else {
              _delimiterError = true;
              _config.delimiter = Papa4.DefaultDelimiter;
            }
            _results.meta.delimiter = _config.delimiter;
          } else if (isFunction(_config.delimiter)) {
            _config.delimiter = _config.delimiter(input);
            _results.meta.delimiter = _config.delimiter;
          }
          var parserConfig = copy(_config);
          parserConfig.header = needsHeaderRow();
          if (_config.preview && _config.header)
            parserConfig.preview++;
          _input = input;
          _parser = new Parser(parserConfig);
          _results = _parser.parse(_input, baseIndex, ignoreLastRow);
          processResults();
          return _paused ? { meta: { paused: true } } : _results || { meta: { paused: false } };
        };
        this.paused = function() {
          return _paused;
        };
        this.pause = function() {
          _paused = true;
          _parser.abort();
          _input = isFunction(_config.chunk) ? "" : _input.substring(_parser.getCharIndex());
        };
        this.resume = function() {
          if (self2.streamer._halted) {
            _paused = false;
            self2.streamer.parseChunk(_input, true);
          } else {
            setTimeout(self2.resume, 3);
          }
        };
        this.aborted = function() {
          return _aborted;
        };
        this.abort = function() {
          _aborted = true;
          _parser.abort();
          _results.meta.aborted = true;
          if (isFunction(_config.complete))
            _config.complete(_results);
          _input = "";
        };
        this.guessLineEndings = function(input, quoteChar) {
          input = input.substring(0, 1024 * 1024);
          var re = new RegExp(escapeRegExp(quoteChar) + "([^]*?)" + escapeRegExp(quoteChar), "gm");
          input = input.replace(re, "");
          var r = input.split("\r");
          var n = input.split("\n");
          var nAppearsFirst = n.length > 1 && n[0].length < r[0].length;
          if (r.length === 1 || nAppearsFirst)
            return "\n";
          var numWithN = 0;
          for (var i = 0; i < r.length; i++) {
            if (r[i][0] === "\n")
              numWithN++;
          }
          return numWithN >= r.length / 2 ? "\r\n" : "\r";
        };
        function testEmptyLine(s) {
          return _config.skipEmptyLines === "greedy" ? s.join("").trim() === "" : s.length === 1 && s[0].length === 0;
        }
        function testFloat(s) {
          if (FLOAT.test(s)) {
            var floatValue = parseFloat(s);
            if (floatValue > MIN_FLOAT && floatValue < MAX_FLOAT) {
              return true;
            }
          }
          return false;
        }
        function processResults() {
          if (_results && _delimiterError) {
            addError("Delimiter", "UndetectableDelimiter", "Unable to auto-detect delimiting character; defaulted to '" + Papa4.DefaultDelimiter + "'");
            _delimiterError = false;
          }
          if (_config.skipEmptyLines) {
            _results.data = _results.data.filter(function(d) {
              return !testEmptyLine(d);
            });
          }
          if (needsHeaderRow())
            fillHeaderFields();
          return applyHeaderAndDynamicTypingAndTransformation();
        }
        function needsHeaderRow() {
          return _config.header && _fields.length === 0;
        }
        function fillHeaderFields() {
          if (!_results)
            return;
          function addHeader(header2) {
            _fields.push(header2);
          }
          if (Array.isArray(_results.data[0])) {
            for (var i = 0; needsHeaderRow() && i < _results.data.length; i++)
              _results.data[i].forEach(addHeader);
            _results.data.splice(0, 1);
          } else
            _results.data.forEach(addHeader);
        }
        function shouldApplyDynamicTyping(field) {
          if (_config.dynamicTypingFunction && _config.dynamicTyping[field] === void 0) {
            _config.dynamicTyping[field] = _config.dynamicTypingFunction(field);
          }
          return (_config.dynamicTyping[field] || _config.dynamicTyping) === true;
        }
        function parseDynamic(field, value) {
          if (shouldApplyDynamicTyping(field)) {
            if (value === "true" || value === "TRUE")
              return true;
            else if (value === "false" || value === "FALSE")
              return false;
            else if (testFloat(value))
              return parseFloat(value);
            else if (ISO_DATE.test(value))
              return new Date(value);
            else
              return value === "" ? null : value;
          }
          return value;
        }
        function applyHeaderAndDynamicTypingAndTransformation() {
          if (!_results || !_config.header && !_config.dynamicTyping && !_config.transform)
            return _results;
          function processRow(rowSource, i) {
            var row = _config.header ? {} : [];
            var j;
            for (j = 0; j < rowSource.length; j++) {
              var field = j;
              var value = rowSource[j];
              if (_config.header)
                field = j >= _fields.length ? "__parsed_extra" : _fields[j];
              if (_config.transform)
                value = _config.transform(value, field);
              value = parseDynamic(field, value);
              if (field === "__parsed_extra") {
                row[field] = row[field] || [];
                row[field].push(value);
              } else
                row[field] = value;
            }
            if (_config.header) {
              if (j > _fields.length)
                addError("FieldMismatch", "TooManyFields", "Too many fields: expected " + _fields.length + " fields but parsed " + j, _rowCounter + i);
              else if (j < _fields.length)
                addError("FieldMismatch", "TooFewFields", "Too few fields: expected " + _fields.length + " fields but parsed " + j, _rowCounter + i);
            }
            return row;
          }
          var incrementBy = 1;
          if (!_results.data.length || Array.isArray(_results.data[0])) {
            _results.data = _results.data.map(processRow);
            incrementBy = _results.data.length;
          } else
            _results.data = processRow(_results.data, 0);
          if (_config.header && _results.meta)
            _results.meta.fields = _fields;
          _rowCounter += incrementBy;
          return _results;
        }
        function guessDelimiter(input, newline, skipEmptyLines, comments, delimitersToGuess) {
          var bestDelim, bestDelta, fieldCountPrevRow, maxFieldCount;
          delimitersToGuess = delimitersToGuess || [",", "	", "|", ";", Papa4.RECORD_SEP, Papa4.UNIT_SEP];
          for (var i = 0; i < delimitersToGuess.length; i++) {
            var delim = delimitersToGuess[i];
            var delta = 0, avgFieldCount = 0, emptyLinesCount = 0;
            fieldCountPrevRow = void 0;
            var preview = new Parser({
              comments,
              delimiter: delim,
              newline,
              preview: 10
            }).parse(input);
            for (var j = 0; j < preview.data.length; j++) {
              if (skipEmptyLines && testEmptyLine(preview.data[j])) {
                emptyLinesCount++;
                continue;
              }
              var fieldCount = preview.data[j].length;
              avgFieldCount += fieldCount;
              if (typeof fieldCountPrevRow === "undefined") {
                fieldCountPrevRow = fieldCount;
                continue;
              } else if (fieldCount > 0) {
                delta += Math.abs(fieldCount - fieldCountPrevRow);
                fieldCountPrevRow = fieldCount;
              }
            }
            if (preview.data.length > 0)
              avgFieldCount /= preview.data.length - emptyLinesCount;
            if (avgFieldCount > 1.99 && (typeof bestDelta === "undefined" || delta < bestDelta || delta === bestDelta && avgFieldCount > maxFieldCount)) {
              bestDelta = delta;
              bestDelim = delim;
              maxFieldCount = avgFieldCount;
            }
          }
          _config.delimiter = bestDelim;
          return {
            successful: !!bestDelim,
            bestDelimiter: bestDelim
          };
        }
        function addError(type, code, msg, row) {
          var error2 = {
            type,
            code,
            message: msg
          };
          if (row !== void 0) {
            error2.row = row;
          }
          _results.errors.push(error2);
        }
      }
      function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      function Parser(config) {
        config = config || {};
        var delim = config.delimiter;
        var newline = config.newline;
        var comments = config.comments;
        var step = config.step;
        var preview = config.preview;
        var fastMode = config.fastMode;
        var quoteChar;
        var renamedHeaders = null;
        var headerParsed = false;
        if (config.quoteChar === void 0 || config.quoteChar === null) {
          quoteChar = '"';
        } else {
          quoteChar = config.quoteChar;
        }
        var escapeChar = quoteChar;
        if (config.escapeChar !== void 0) {
          escapeChar = config.escapeChar;
        }
        if (typeof delim !== "string" || Papa4.BAD_DELIMITERS.indexOf(delim) > -1)
          delim = ",";
        if (comments === delim)
          throw new Error("Comment character same as delimiter");
        else if (comments === true)
          comments = "#";
        else if (typeof comments !== "string" || Papa4.BAD_DELIMITERS.indexOf(comments) > -1)
          comments = false;
        if (newline !== "\n" && newline !== "\r" && newline !== "\r\n")
          newline = "\n";
        var cursor = 0;
        var aborted = false;
        this.parse = function(input, baseIndex, ignoreLastRow) {
          if (typeof input !== "string")
            throw new Error("Input must be a string");
          var inputLen = input.length, delimLen = delim.length, newlineLen = newline.length, commentsLen = comments.length;
          var stepIsFunction = isFunction(step);
          cursor = 0;
          var data = [], errors = [], row = [], lastCursor = 0;
          if (!input)
            return returnable();
          if (fastMode || fastMode !== false && input.indexOf(quoteChar) === -1) {
            var rows = input.split(newline);
            for (var i = 0; i < rows.length; i++) {
              row = rows[i];
              cursor += row.length;
              if (i !== rows.length - 1)
                cursor += newline.length;
              else if (ignoreLastRow)
                return returnable();
              if (comments && row.substring(0, commentsLen) === comments)
                continue;
              if (stepIsFunction) {
                data = [];
                pushRow(row.split(delim));
                doStep();
                if (aborted)
                  return returnable();
              } else
                pushRow(row.split(delim));
              if (preview && i >= preview) {
                data = data.slice(0, preview);
                return returnable(true);
              }
            }
            return returnable();
          }
          var nextDelim = input.indexOf(delim, cursor);
          var nextNewline = input.indexOf(newline, cursor);
          var quoteCharRegex = new RegExp(escapeRegExp(escapeChar) + escapeRegExp(quoteChar), "g");
          var quoteSearch = input.indexOf(quoteChar, cursor);
          for (; ; ) {
            if (input[cursor] === quoteChar) {
              quoteSearch = cursor;
              cursor++;
              for (; ; ) {
                quoteSearch = input.indexOf(quoteChar, quoteSearch + 1);
                if (quoteSearch === -1) {
                  if (!ignoreLastRow) {
                    errors.push({
                      type: "Quotes",
                      code: "MissingQuotes",
                      message: "Quoted field unterminated",
                      row: data.length,
                      // row has yet to be inserted
                      index: cursor
                    });
                  }
                  return finish();
                }
                if (quoteSearch === inputLen - 1) {
                  var value = input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar);
                  return finish(value);
                }
                if (quoteChar === escapeChar && input[quoteSearch + 1] === escapeChar) {
                  quoteSearch++;
                  continue;
                }
                if (quoteChar !== escapeChar && quoteSearch !== 0 && input[quoteSearch - 1] === escapeChar) {
                  continue;
                }
                if (nextDelim !== -1 && nextDelim < quoteSearch + 1) {
                  nextDelim = input.indexOf(delim, quoteSearch + 1);
                }
                if (nextNewline !== -1 && nextNewline < quoteSearch + 1) {
                  nextNewline = input.indexOf(newline, quoteSearch + 1);
                }
                var checkUpTo = nextNewline === -1 ? nextDelim : Math.min(nextDelim, nextNewline);
                var spacesBetweenQuoteAndDelimiter = extraSpaces(checkUpTo);
                if (input.substr(quoteSearch + 1 + spacesBetweenQuoteAndDelimiter, delimLen) === delim) {
                  row.push(input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar));
                  cursor = quoteSearch + 1 + spacesBetweenQuoteAndDelimiter + delimLen;
                  if (input[quoteSearch + 1 + spacesBetweenQuoteAndDelimiter + delimLen] !== quoteChar) {
                    quoteSearch = input.indexOf(quoteChar, cursor);
                  }
                  if (nextDelim !== -1 && nextDelim < cursor)
                    nextDelim = input.indexOf(delim, cursor);
                  if (nextNewline !== -1 && nextNewline < cursor)
                    nextNewline = input.indexOf(newline, cursor);
                  break;
                }
                var spacesBetweenQuoteAndNewLine = extraSpaces(nextNewline);
                if (input.substring(quoteSearch + 1 + spacesBetweenQuoteAndNewLine, quoteSearch + 1 + spacesBetweenQuoteAndNewLine + newlineLen) === newline) {
                  row.push(input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar));
                  saveRow(quoteSearch + 1 + spacesBetweenQuoteAndNewLine + newlineLen);
                  if (nextDelim !== -1 && nextDelim < cursor)
                    nextDelim = input.indexOf(delim, cursor);
                  quoteSearch = input.indexOf(quoteChar, cursor);
                  if (stepIsFunction) {
                    doStep();
                    if (aborted)
                      return returnable();
                  }
                  if (preview && data.length >= preview)
                    return returnable(true);
                  break;
                }
                errors.push({
                  type: "Quotes",
                  code: "InvalidQuotes",
                  message: "Trailing quote on quoted field is malformed",
                  row: data.length,
                  // row has yet to be inserted
                  index: cursor
                });
                quoteSearch++;
                continue;
              }
              continue;
            }
            if (comments && row.length === 0 && input.substring(cursor, cursor + commentsLen) === comments) {
              if (nextNewline === -1)
                return returnable();
              cursor = nextNewline + newlineLen;
              nextNewline = input.indexOf(newline, cursor);
              if (nextDelim !== -1 && nextDelim < cursor)
                nextDelim = input.indexOf(delim, cursor);
              continue;
            }
            if (nextDelim !== -1 && (nextDelim < nextNewline || nextNewline === -1)) {
              row.push(input.substring(cursor, nextDelim));
              cursor = nextDelim + delimLen;
              nextDelim = input.indexOf(delim, cursor);
              continue;
            }
            if (nextNewline !== -1) {
              row.push(input.substring(cursor, nextNewline));
              saveRow(nextNewline + newlineLen);
              if (stepIsFunction) {
                doStep();
                if (aborted)
                  return returnable();
              }
              if (preview && data.length >= preview)
                return returnable(true);
              continue;
            }
            break;
          }
          return finish();
          function pushRow(row2) {
            data.push(row2);
            lastCursor = cursor;
          }
          function extraSpaces(index) {
            var spaceLength = 0;
            if (index !== -1) {
              var textBetweenClosingQuoteAndIndex = input.substring(quoteSearch + 1, index);
              if (textBetweenClosingQuoteAndIndex && textBetweenClosingQuoteAndIndex.trim() === "") {
                spaceLength = textBetweenClosingQuoteAndIndex.length;
              }
            }
            return spaceLength;
          }
          function finish(value2) {
            if (ignoreLastRow)
              return returnable();
            if (typeof value2 === "undefined")
              value2 = input.substring(cursor);
            row.push(value2);
            cursor = inputLen;
            pushRow(row);
            if (stepIsFunction)
              doStep();
            return returnable();
          }
          function saveRow(newCursor) {
            cursor = newCursor;
            pushRow(row);
            row = [];
            nextNewline = input.indexOf(newline, cursor);
          }
          function returnable(stopped) {
            if (config.header && !baseIndex && data.length && !headerParsed) {
              const result = data[0];
              const headerCount = /* @__PURE__ */ Object.create(null);
              const usedHeaders = new Set(result);
              let duplicateHeaders = false;
              for (let i2 = 0; i2 < result.length; i2++) {
                let header2 = stripBom(result[i2]);
                if (isFunction(config.transformHeader))
                  header2 = config.transformHeader(header2, i2);
                if (!headerCount[header2]) {
                  headerCount[header2] = 1;
                  result[i2] = header2;
                } else {
                  let newHeader;
                  let suffixCount = headerCount[header2];
                  do {
                    newHeader = `${header2}_${suffixCount}`;
                    suffixCount++;
                  } while (usedHeaders.has(newHeader));
                  usedHeaders.add(newHeader);
                  result[i2] = newHeader;
                  headerCount[header2]++;
                  duplicateHeaders = true;
                  if (renamedHeaders === null) {
                    renamedHeaders = {};
                  }
                  renamedHeaders[newHeader] = header2;
                }
                usedHeaders.add(header2);
              }
              if (duplicateHeaders) {
                console.warn("Duplicate headers found and renamed.");
              }
              headerParsed = true;
            }
            return {
              data,
              errors,
              meta: {
                delimiter: delim,
                linebreak: newline,
                aborted,
                truncated: !!stopped,
                cursor: lastCursor + (baseIndex || 0),
                renamedHeaders
              }
            };
          }
          function doStep() {
            step(returnable());
            data = [];
            errors = [];
          }
        };
        this.abort = function() {
          aborted = true;
        };
        this.getCharIndex = function() {
          return cursor;
        };
      }
      function newWorker() {
        if (!Papa4.WORKERS_SUPPORTED)
          return false;
        var workerUrl = getWorkerBlob();
        var w = new global.Worker(workerUrl);
        w.onmessage = mainThreadReceivedMessage;
        w.id = workerIdCounter++;
        workers[w.id] = w;
        return w;
      }
      function mainThreadReceivedMessage(e) {
        var msg = e.data;
        var worker = workers[msg.workerId];
        var aborted = false;
        if (msg.error)
          worker.userError(msg.error, msg.file);
        else if (msg.results && msg.results.data) {
          var abort = function() {
            aborted = true;
            completeWorker(msg.workerId, { data: [], errors: [], meta: { aborted: true } });
          };
          var handle = {
            abort,
            pause: notImplemented,
            resume: notImplemented
          };
          if (isFunction(worker.userStep)) {
            for (var i = 0; i < msg.results.data.length; i++) {
              worker.userStep({
                data: msg.results.data[i],
                errors: msg.results.errors,
                meta: msg.results.meta
              }, handle);
              if (aborted)
                break;
            }
            delete msg.results;
          } else if (isFunction(worker.userChunk)) {
            worker.userChunk(msg.results, handle, msg.file);
            delete msg.results;
          }
        }
        if (msg.finished && !aborted)
          completeWorker(msg.workerId, msg.results);
      }
      function completeWorker(workerId, results) {
        var worker = workers[workerId];
        if (isFunction(worker.userComplete))
          worker.userComplete(results);
        worker.terminate();
        delete workers[workerId];
      }
      function notImplemented() {
        throw new Error("Not implemented.");
      }
      function workerThreadReceivedMessage(e) {
        var msg = e.data;
        if (typeof Papa4.WORKER_ID === "undefined" && msg)
          Papa4.WORKER_ID = msg.workerId;
        if (typeof msg.input === "string") {
          global.postMessage({
            workerId: Papa4.WORKER_ID,
            results: Papa4.parse(msg.input, msg.config),
            finished: true
          });
        } else if (global.File && msg.input instanceof File || msg.input instanceof Object) {
          var results = Papa4.parse(msg.input, msg.config);
          if (results)
            global.postMessage({
              workerId: Papa4.WORKER_ID,
              results,
              finished: true
            });
        }
      }
      function copy(obj) {
        if (typeof obj !== "object" || obj === null)
          return obj;
        var cpy = Array.isArray(obj) ? [] : {};
        for (var key2 in obj)
          cpy[key2] = copy(obj[key2]);
        return cpy;
      }
      function bindFunction(f, self2) {
        return function() {
          f.apply(self2, arguments);
        };
      }
      function isFunction(func) {
        return typeof func === "function";
      }
      return Papa4;
    });
  }
});

// cli.mjs
import { readFileSync, statSync } from "node:fs";
import { parseArgs } from "node:util";

// checks.mjs
var import_papaparse = __toESM(require_papaparse(), 1);
var LIMIT = 1e5;
var MAX_BYTES = 16 * 1024 * 1024;
var header = (s) => (s || "").trim().toLowerCase().replace(/[\s_-]+/g, " ");
var heads = [["redirect from", "source", "source url", "old url", "from", "old path", "source path"], ["redirect to", "destination", "destination url", "new url", "to", "new path", "target", "target url", "destination path"]];
function readTable(text, label = "Proposed redirects", inventory = false) {
  if (typeof text !== "string" || !text.trim()) throw Error(label + " is empty. Choose a file with data rows.");
  if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) throw Error(label + " exceeds 16 MiB. Use a smaller UTF-8 file.");
  if (/[\0\uFFFD]/.test(text)) throw Error(label + " needs UTF-8 encoding. Re-export as CSV UTF-8.");
  const first = text.replace(/^\uFEFF/, "").trimStart().split(/[\n\r]/, 1)[0];
  const delimiter = first.includes("	") ? "	" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const data = [];
  import_papaparse.default.parse(text, { delimiter, skipEmptyLines: "greedy", step(row, p) {
    if (row.errors.length) {
      p.abort();
      throw Error(label + " has a broken quote near record " + (data.length + 1) + ". Check the CSV and try again.");
    }
    if (data.length > LIMIT || row.data.length > 150) {
      p.abort();
      throw Error("Use up to 100,000 rows and 150 columns per file.");
    }
    data.push(row.data);
  } });
  const names3 = (data[0] || []).map(header);
  if (inventory) {
    const paths = names3.flatMap((n, i) => ["address", "url", "path", "page", "top pages", "landing page", "live url"].includes(n) ? [i] : []);
    const statuses = names3.flatMap((n, i) => ["status code", "http status", "http status code"].includes(n) ? [i] : []);
    if (paths.length > 1 || statuses.length > 1) throw Error("Use one Address or URL column and at most one HTTP status code column for live pages.");
    const idx = paths[0] ?? -1, status2 = statuses[0] ?? -1;
    const set = /* @__PURE__ */ new Set(), exactPaths = /* @__PURE__ */ new Set();
    let site = null;
    for (const [i, row] of data.entries()) {
      if (i === 0 && idx >= 0) continue;
      if (idx < 0 && row.length !== 1) throw Error("Add a URL or Address header to your list of live pages.");
      if (row.length !== names3.length) throw Error("Live pages, record " + (i + 1) + ". The number of columns changed. Check CSV quoting.");
      if (status2 >= 0 && row[status2].trim() !== "200") throw Error("Live pages, record " + (i + 1) + ". Filter the crawl to final HTTP 200 pages. Use the crawl comparison for redirect responses.");
      let val = (row[Math.max(idx, 0)] || "").trim(), origin = "";
      if (/[?#*]/.test(val)) throw Error("Live pages, record " + (i + 1) + ". Supply the verified base path without a query, fragment or wildcard.");
      if (/^https?:\/\//i.test(val)) {
        const parts = val.match(/^https?:\/\/([^/]+)(.*)$/i);
        if (!parts || /[@\s\\\u0000-\u001f\u007f]/.test(parts[1])) throw Error("Live pages, record " + (i + 1) + ". Use full URLs without credentials.");
        try {
          origin = new URL(val).origin;
        } catch {
          throw Error("Live pages, record " + (i + 1) + ". Check the URL.");
        }
        val = parts[2] || "/";
      }
      if (site !== null && site !== origin) throw Error("Live pages, record " + (i + 1) + ". Use one origin (scheme, host and port), or paths only. Separate different stores.");
      site = origin;
      if (!/^\/(?!\/)/.test(val) || unsafe(val)) throw Error("Invalid live page at record " + (i + 1) + ". Use full URLs or paths starting with /.");
      set.add(key(val));
      exactPaths.add(val);
    }
    if (!set.size || data.length - Number(idx >= 0) > LIMIT) throw Error("Include 1 to 100,000 live paths.");
    Object.defineProperty(set, "exactPaths", { value: exactPaths });
    return set;
  }
  const pos = heads.map((aliases) => names3.flatMap((v, i) => aliases.includes(v) ? [i] : []));
  const raw = pos.every((p) => !p.length) && data[0]?.length === 2 && /^(\/|https?:\/\/)/i.test(names3[0]);
  if (!raw && pos.some((p) => p.length !== 1)) throw Error(label + " needs one \u201CRedirect from\u201D and one \u201CRedirect to\u201D header. Use the template or paste two columns starting with /.");
  const cols = raw ? [0, 1] : pos.map((p) => p[0]);
  if (data.length <= Number(!raw)) throw Error(label + " only has a header. Add at least one redirect.");
  if (data.length - Number(!raw) > LIMIT) throw Error("Use up to 100,000 redirects per file.");
  return data.slice(raw ? 0 : 1).map((cells, i) => ({
    n: i + (raw ? 1 : 2),
    from: (cells[cols[0]] || "").trim(),
    to: (cells[cols[1]] || "").trim(),
    malformed: cells.length !== names3.length
  }));
}
function unsafe(s) {
  if (s.length > 2048 || /[\s\\\u0000-\u001f\u007f<>^|{}"\u202a-\u202e\u2066-\u2069]/u.test(s) || /\/{2}|%(?:0[0-9a-f]|1[0-9a-f]|2f|5c|7f|25|3f|23)/i.test(s)) return true;
  try {
    const d = decodeURIComponent(s);
    return /(^|\/)\.{1,2}(\/|$)|[\\\u0000-\u001f\u007f<>|{}"\u202a-\u202e\u2066-\u2069]/.test(d);
  } catch {
    return true;
  }
}
function key(s) {
  try {
    s = decodeURIComponent(s);
  } catch {
  }
  return s.normalize("NFC").toLowerCase().replace(/\/+$/, "").replace(/\.html$/, "") || "/";
}
function verdict(status2, issue, advice) {
  return { status: status2, issue, advice };
}
var held = (issue, msg) => verdict("hold", issue, msg);
var review = (issue, msg) => verdict("review", issue, msg);
var clean = verdict("ready", "Direct", "Check that the old URL is broken and the new page is live.");
function pathCheck(r) {
  if (r.malformed) return held("Column count", "Check for missing fields or unquoted commas in this CSV record.");
  if (!r.from || !r.to) return held("Missing value", "Supply both the source path and the destination.");
  if (!r.from.startsWith("/") || unsafe(r.from)) return held("Invalid source", "Use a single leading slash, no domain, no whitespace and valid path encoding.");
  if (r.from.includes("*") || r.to.includes("*")) return review("Possible wildcard", "Check each literal source and target. Pattern rules require manual review.");
  if (/[?#]/.test(r.from)) return review("Query or fragment", "Match the base page separately. Test parameters and fragments on the storefront.");
  const k = r.k;
  const local = k.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/)/i, "");
  if (k === "/" || local === "/404" || k === "/404") return held("Store system page", "Leave the storefront root and the error page out of this import.");
  for (const p of [k, local]) {
    if (/^\/(?:apps|application|carts?|orders|services|shop)/.test(p) || /^\/(?:a|community|tools)(?:\/|$)/.test(p) || /^\/(?:products|collections(?:\/(?:vendors|types|all))?)$/.test(p))
      return held("Reserved path", "Remove this Shopify system path or verify the prefix with Shopify before importing.");
    if (/^\/collections\/[^/]+\/[^/]+$/.test(p))
      return held("Collection filter", "Shopify treats this as a collection tag path. Check the collection template instead.");
    if (/^\/(?:account|admin|checkout|checkouts|search|policies)(\/|$)/.test(p) || /\/(?:shop|services)$/.test(p))
      return review("Storefront route", "Verify that the source is not controlled by the platform or customer accounts.");
  }
  if (/^https?:\/\//i.test(r.to)) {
    try {
      const u = new URL(r.to);
      if (!u.host || u.username || u.password || /[\s\\]/.test(r.to)) throw Error();
    } catch {
      return held("Invalid URL", "Fix the destination URL.");
    }
    return review("Full URL", "Verify the host. Use a path for your own domain. Review off-site redirects separately.");
  }
  if (!r.to.startsWith("/") || unsafe(r.to)) return held("Invalid target", "Use a valid storefront path starting with one slash.");
  if (/[?#]/.test(r.to)) return review("Query or fragment", "Test these parameters or anchors manually before using this destination.");
  if (r.k === r.t) return held(r.from === r.to ? "Self-loop" : "Equivalent paths", "A case, slash or .html variation can point back to the same page. Choose a distinct page.");
  if (r.t === "/") return review("Home page", "Confirm that the home page is relevant to the old URL.");
  if (/^\/(?:cart|carts|orders|account|admin|checkouts?|404)(?:\/|$)/.test(r.t)) return review("Sensitive target", "Check this system destination on the live storefront.");
  return null;
}
function prepare(data, existing) {
  return data.map((r) => ({ ...r, existing, k: key(r.from.split(/[?#]/)[0]), t: key(r.to.split(/[?#]/)[0]) }));
}
function analyze(proposed, existing = [], live = null, withCoverage = false) {
  const fresh = prepare(proposed, false), prior = prepare(existing, true);
  const index = /* @__PURE__ */ new Map(), incoming = /* @__PURE__ */ new Map();
  for (const r of [...prior, ...fresh]) {
    if (!r.from.startsWith("/") || !r.k) continue;
    if (!index.has(r.k)) index.set(r.k, []);
    index.get(r.k).push(r);
    if (r.existing && r.to.startsWith("/")) incoming.set(r.t, (incoming.get(r.t) || 0) + 1);
  }
  const graph = /* @__PURE__ */ new Map();
  for (const [k, rows2] of index) {
    const first = rows2[0];
    const conflict = rows2.some((r) => r.to !== first.to || r.from !== first.from || r.malformed);
    let issue = pathCheck(first);
    if (!issue && conflict) issue = held(rows2.some((r) => r.existing) ? "Would overwrite" : "Conflict", "This source has different rules or equivalent spellings. Choose a single mapping first.");
    if (!issue && live?.has(k)) issue = held("Live source", "The supplied inventory lists this page as live. Shopify redirects only broken sources.");
    if (!issue && !first.existing && incoming.has(k)) issue = review("Existing inbound", "This would extend " + incoming.get(k) + " existing redirect(s). Review their final targets before adding it.");
    graph.set(k, { first, issue, conflict });
  }
  const memo = /* @__PURE__ */ new Map();
  function resolve(start) {
    const path = [], seen = /* @__PURE__ */ new Set();
    let cursor = start;
    let end;
    while (true) {
      if (memo.has(cursor)) {
        end = memo.get(cursor);
        break;
      }
      if (seen.has(cursor)) {
        end = { fail: held("Redirect loop", "Break the cycle. Point every affected source to a final page outside this loop.") };
        break;
      }
      const item = graph.get(cursor);
      if (!item || item.issue) {
        end = { fail: held("Unsafe chain", "A later step needs review. Fix that source first and recheck.") };
        break;
      }
      path.push(cursor);
      seen.add(cursor);
      const r = item.first, next = graph.get(r.t);
      if (!next) {
        if (live && !live.has(r.t)) end = { fail: review("Unlisted target", "This destination is missing from the supplied live inventory. Verify the page or add it to the inventory.") };
        else if (live?.exactPaths && !live.exactPaths.has(r.to)) end = { fail: review("Target spelling", "The working page differs by case, encoding, .html or trailing slash. Check the exact destination.") };
        else end = { dest: r.to, hops: 0 };
        break;
      }
      if (next.first.from !== r.to) {
        end = { fail: review("Path variation", "An intermediate path differs by case, encoding, .html or trailing slash. Check it manually.") };
        break;
      }
      cursor = r.t;
    }
    for (let i = path.length - 1; i >= 0; i--) {
      if (!end.fail) end = { dest: end.dest, hops: end.hops + 1 };
      memo.set(path[i], end);
    }
    return end;
  }
  const counts = { ready: 0, chain: 0, hold: 0, review: 0, skip: 0 };
  const rows = fresh.map((r) => {
    const item = graph.get(r.k);
    let judge = pathCheck(r), output = "", hops = 0;
    if (!judge && item?.conflict) judge = held(item.first.existing ? "Would overwrite" : "Conflict", "The same source has more than one rule or spelling. Resolve the difference before importing.");
    if (!judge && item?.issue) judge = item.issue;
    if (!judge && item?.first !== r) judge = verdict("skip", item?.first.existing ? "Already in store" : "Duplicate", "The same rule already exists. This copy is excluded.");
    if (!judge) {
      const end = resolve(r.k);
      if (end.fail) judge = end.fail;
      else {
        output = end.dest;
        hops = end.hops;
        judge = hops > 1 ? verdict("chain", "Chain \xB7 " + hops + " hops", "Replace the intermediate path with the final destination.") : clean;
      }
    }
    counts[judge.status]++;
    return { ...r, ...judge, output, hops };
  });
  const report = { rows, counts, existing: prior.length, live: live?.size || 0, capacity: index.size };
  if (withCoverage) {
    const sources = /* @__PURE__ */ new Map();
    for (const [k, item] of graph) {
      const r = item.first;
      const end = item.issue ? null : resolve(k);
      const issue = item.issue || end?.fail;
      const status2 = issue ? "review" : r.existing ? end.hops > 1 ? "review" : "existing" : "proposed";
      sources.set(k, {
        from: r.from,
        number: r.n,
        existing: r.existing,
        status: status2,
        issue: issue?.issue || (end.hops > 1 ? r.existing ? "Chain in current rules" : "Shortened chain" : "Direct"),
        destination: issue ? "" : end.dest
      });
    }
    for (const r of fresh) {
      if (!/^https?:\/\//i.test(r.from)) continue;
      try {
        const path = new URL(r.from).pathname, k = key(path);
        if (!sources.has(k)) sources.set(k, { from: path, number: r.n, existing: false, status: "review", issue: "Full URL in source", destination: "" });
      } catch {
      }
    }
    Object.defineProperty(report, "sources", { value: sources });
  }
  return report;
}

// compare.mjs
var import_papaparse2 = __toESM(require_papaparse(), 1);
var names = {
  start: "Address",
  end: "Final Address",
  code: "Status Code 1",
  final: "Final Status Code",
  hops: "Number of Redirects",
  loop: "Redirect Loop",
  temp: "Temp Redirect in Chain",
  index: "Indexability",
  why: "Indexability Status",
  method: "Redirect Type 1",
  chain: "Chain Type"
};
var required = ["start", "end", "code", "final", "hops"];
var normalize = (s) => s.trim().replace(/[\s_-]+/g, " ").toLowerCase();
var yes = (s) => /^(true|yes|1)$/i.test(s);
var bit = (s) => /^(true|yes|1|false|no|0|)$/i.test(s);
var status = (s) => /^[1-5]\d\d$/.test(s) ? Number(s) : null;
function address(text, origin = "") {
  if (!text || text.length > 4096 || /[\s\\\u0000-\u001f\u007f#<>"\u202a-\u202e\u2066-\u2069]/u.test(text)) return null;
  const absolute = /^https?:\/\/[^/]/i.test(text);
  if (!absolute && !(origin && /^\/(?!\/)/.test(text))) return null;
  try {
    const decoded = decodeURIComponent(text);
    if (/[\u0000-\u001f\u007f\\\u202a-\u202e\u2066-\u2069]/.test(decoded) || /(^|\/)\.{1,2}(?:\/|[?#]|$)/.test(decoded)) return null;
    const parsed = absolute ? new URL(text) : new URL(text, origin);
    if (parsed.username || parsed.password || !parsed.hostname || !["https:", "http:"].includes(parsed.protocol)) return null;
    return parsed;
  } catch {
    return null;
  }
}
function root(value, label) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const u = address(raw);
  if (!u || !/^https?:\/\/[^/?#@]+\/?$/i.test(raw) || u.pathname !== "/" || u.search) throw Error("Use an origin like https://store.example for " + label + ". Omit paths, credentials and query strings.");
  return u.origin;
}
function reportColumns(cells) {
  const keys = cells.map(normalize), result = {};
  for (const [key2, name] of Object.entries(names)) {
    const idx = keys.indexOf(normalize(name));
    if (idx < 0 && required.includes(key2)) throw Error("Missing \u201C" + name + "\u201D. Choose the English All Redirects CSV with the start, final, status and hop columns.");
    if (idx >= 0 && idx !== keys.lastIndexOf(normalize(name))) throw Error("There is more than one \u201C" + name + "\u201D column.");
    result[key2] = idx;
  }
  return result;
}
function observedRows(text) {
  if (typeof text !== "string" || !text.trim() || /[\0\uFFFD]/.test(text)) throw Error("Choose a non-empty UTF-8 All Redirects report.");
  if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) throw Error("The crawl report exceeds 16 MiB. Keep the required columns or split into separate batches.");
  const header2 = text.replace(/^\uFEFF/, "").trimStart().split(/[\n\r]/, 1)[0];
  const delimiter = header2.includes("	") ? "	" : header2.includes(";") && !header2.includes(",") ? ";" : ",";
  const index = /* @__PURE__ */ new Map(), origins = /* @__PURE__ */ new Set();
  let columns, count = 0, invalid = 0, width = 0;
  import_papaparse2.default.parse(text, { delimiter, skipEmptyLines: "greedy", step(row, p) {
    if (row.errors.length) {
      p.abort();
      throw Error("Check CSV quoting near crawl record " + (count + (columns ? 2 : 1)) + ".");
    }
    const cells = row.data;
    if (cells.length > 240) {
      p.abort();
      throw Error("Limit the report to 240 columns. Keep the first hop and the fixed columns.");
    }
    if (!columns) {
      columns = reportColumns(cells);
      width = cells.length;
      return;
    }
    if (++count > LIMIT) {
      p.abort();
      throw Error("Use up to 100,000 rows per crawl report.");
    }
    const item = {};
    for (const [name, i] of Object.entries(columns)) item[name] = (cells[i] || "").trim();
    const url = address(item.start);
    if (!url) {
      invalid++;
      return;
    }
    origins.add(url.origin);
    item.malformed = width !== cells.length;
    const prev = index.get(url.href);
    if (prev) {
      prev.visits++;
      return;
    }
    item.visits = 1;
    index.set(url.href, item);
  } });
  if (!count || !index.size) throw Error("The report needs at least one absolute start address using http or https.");
  return { index, origins, count, invalid };
}
function classify(rule, row, duplicate) {
  const result = (status2, reason) => ({ status: status2, reason });
  if (rule.malformed) return result("review", "Check the column count in the plan.");
  if (!rule.key || !rule.goal) return result("review", "Use a full HTTP URL or a path starting with /. Check the origin, encoding and any fragments.");
  if (duplicate) return result("review", "This source appears more than once in the plan.");
  if (rule.key === rule.goal) return result("review", "The plan sends the source to itself.");
  if (!row) return result("missing", "No matching start address in the report. Check the exact host and path.");
  if (row.visits > 1) return result("review", "Multiple crawl records for this start address. Keep one measurement.");
  if (row.malformed) return result("review", "Check the report column count for this start address.");
  if (yes(row.loop)) return result("broken", "The report flagged a redirect loop.");
  const start = status(row.code), end = status(row.final);
  const hops = /^\d{1,6}$/.test(row.hops) ? Number(row.hops) : null;
  if (start >= 400) return result("broken", "The start address returned HTTP " + start + ".");
  if (end >= 400) return result("broken", "The final page returned HTTP " + end + ".");
  if (start >= 200 && start < 300 && hops === 0) return result("broken", "The start address returned content without the planned redirect.");
  const dest = address(row.end);
  if (!dest || !start || !end || hops === null) return result("review", "Incomplete HTTP evidence. Check start and final statuses, full final URL and redirect count.");
  if (hops === 0) return result("review", "The report shows no redirect. Check the first response.");
  if (!bit(row.loop) || !bit(row.temp)) return result("review", "Unrecognized loop or temporary redirect value.");
  if (end !== 200) return result("review", "Expected a final HTTP 200 response.");
  const notes = [];
  if (dest.href !== rule.goal) notes.push("Final URL differs from the plan.");
  if (hops > 1) notes.push(hops + " hops. Check intermediate rules.");
  if ([302, 303, 307].includes(start) || yes(row.temp)) notes.push("Check the temporary redirect.");
  else if (![301, 308].includes(start)) notes.push("Expected an HTTP 301 or 308 at the start.");
  if ([row.chain, row.method].some((v) => v && !/^https? redirect(?:s| chain)?$/i.test(v))) notes.push("Check the reported redirect method.");
  if (row.index && normalize(row.index) !== "indexable" || row.why && normalize(row.why) !== "indexable") notes.push("Review the final page\u2019s indexability.");
  if (notes.length) return result(dest.href !== rule.goal ? "wrong" : "review", notes.join(" "));
  return result("pass", "One permanent hop to the planned URL, ending at HTTP 200.");
}
function compareMap(map, crawl, config = {}) {
  const planned = readTable(map, "Expected redirect map");
  const observed = observedRows(crawl);
  const source = root(config.from, "source site"), target = root(config.to, "destination site");
  const relative = planned.some((r) => /^\/(?!\/)/.test(r.from));
  if (relative && !source && observed.origins.size !== 1) throw Error("The crawl has multiple source sites. Enter the source site or use full URLs in the plan.");
  const inferred = relative && !source ? [...observed.origins][0] : "";
  const occurrences = /* @__PURE__ */ new Map();
  for (const r of planned) {
    const start = address(r.from, source || inferred);
    r.key = start?.href || "";
    r.goal = address(r.to, target || start?.origin)?.href || "";
    if (r.key) occurrences.set(r.key, (occurrences.get(r.key) || 0) + 1);
  }
  const counts = { wrong: 0, broken: 0, review: 0, missing: 0, pass: 0 };
  let extra = 0;
  for (const [key2, item] of observed.index) if (!occurrences.has(key2)) extra += item.visits;
  const rows = planned.map((rule) => {
    const rec = observed.index.get(rule.key);
    const verdict2 = classify(rule, rec, occurrences.get(rule.key) > 1);
    counts[verdict2.status]++;
    const single = rec && rec.visits === 1 && !rec.malformed ? rec : null;
    return {
      n: rule.n,
      from: rule.key || rule.from,
      expected: rule.goal || rule.to,
      actual: single?.end || "",
      start: single?.code || "",
      final: single?.final || "",
      hops: single?.hops || "",
      ...verdict2
    };
  });
  return { rows, counts, source: relative ? source || inferred : "", inferred: !!inferred, target: planned.some((r) => r.to.startsWith("/")) ? target : "", observed: observed.count, extra, invalid: observed.invalid };
}

// coverage.mjs
var import_papaparse3 = __toESM(require_papaparse(), 1);
var coverageLabels = { gap: "Unlisted", review: "Needs review", proposed: "Proposed", existing: "Current rule", live: "Listed live" };
var error = (num, msg) => Error("Pages CSV, record " + num + ". " + msg);
var urlHeads = ["top pages", "page", "url", "page url", "landing page", "address", "path"];
var normalize2 = (s) => s.trim().toLowerCase().replace(/[\s_-]+/g, " ");
function parsePage(raw, n) {
  const s = raw.trim();
  if (!s || s.length > 8192 || /[\s\\\u0000-\u001f\u007f<>"]/.test(s) || s.startsWith("//"))
    throw error(n, "Use a complete URL or a path starting with one slash.");
  let site = "", value = s;
  if (!s.startsWith("/")) {
    const p = s.match(/^https?:\/\/([^/?#]+)(.*)$/i);
    if (!p || p[1].includes("@")) throw error(n, "Use http or https without credentials, or a path.");
    let u;
    try {
      u = new URL(s);
    } catch {
      throw error(n, "Check the page URL and export again.");
    }
    site = u.origin;
    value = p[2].startsWith("/") ? p[2] : "/" + p[2];
  }
  const path = value.split(/[?#]/, 1)[0];
  const reason = value !== path ? "Parameters or fragment" : unsafe(path) || path.includes("*") ? "Unusual path" : "";
  return { site, path, reason, value };
}
function readPages(text) {
  if (typeof text !== "string" || !text.trim() || /[\0\uFFFD]/.test(text)) throw Error("Use an English UTF-8 Pages CSV with Top pages and Clicks columns.");
  if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) throw Error("Use a Pages CSV up to 16 MiB.");
  const raw = text.replace(/^\uFEFF/, "").trimStart(), first = raw.split(/[\r\n]/, 1)[0];
  const delimiter = first.includes("	") ? "	" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const all = [], seen = /* @__PURE__ */ new Set();
  let fail, site = null, cols = 0, p = -1, c = -1, total = 0;
  import_papaparse3.default.parse(raw, { delimiter, skipEmptyLines: "greedy", step(row, parser) {
    const n = cols ? all.length + 2 : 1;
    try {
      if (row.errors.length || row.data.length > 150) throw error(n, "Check CSV quotes and keep only the page and click columns if needed.");
      if (!cols) {
        const h = row.data.map(normalize2);
        const pages = h.flatMap((v, i) => urlHeads.includes(v) ? [i] : []);
        const clicks2 = h.flatMap((v, i) => v === "clicks" ? [i] : []);
        if (pages.length !== 1 || clicks2.length !== 1) throw Error("Use the Pages tab, with one \u201CTop pages\u201D or \u201CURL\u201D column and one \u201CClicks\u201D column. Exclude queries and dates.");
        cols = h.length;
        p = pages[0];
        c = clicks2[0];
        return;
      }
      if (all.length >= LIMIT) throw Error("Use up to 100,000 page rows.");
      if (cols !== row.data.length) throw error(n, "Column count changed. Quote numbers with thousands separators.");
      const { site: origin, path, reason, value: fingerprint } = parsePage(row.data[p], n);
      if (site !== null && site !== origin) throw error(n, "Use a single origin (scheme, host and port), or paths only. Separate sites and protocols before comparing.");
      site = origin;
      const value = row.data[c].trim();
      if (!/^(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)$/.test(value)) throw error(n, "Clicks must be a nonnegative whole number. Check the delimiter and number format.");
      const clicks = Number(value.replaceAll(",", ""));
      if (!Number.isSafeInteger(clicks + total)) throw error(n, "Click total is too large to represent exactly.");
      const key2 = fingerprint;
      if (seen.has(key2)) throw error(n, "Repeated page. Supply one row per page for one reporting period.");
      seen.add(key2);
      total += clicks;
      all.push({ n, path, reason, clicks });
    } catch (e) {
      fail = e;
      parser.abort();
    }
  } });
  if (fail) throw fail;
  if (!all.length) throw Error("Add at least one page with its click count.");
  return { pages: all, total, site };
}
function classify2(r, report, live) {
  const manual = (why) => ({ status: "review", reason: why, action: "Inspect this page before deciding on a redirect." });
  if (r.reason) return manual(r.reason);
  const k = key(r.path), rule = report.sources.get(k);
  if (rule) {
    if (rule.from !== r.path) return manual("Path spelling differs");
    if (rule.status === "review") return { ...manual(rule.issue), record: rule.number, current: rule.existing };
    return {
      status: rule.status,
      reason: rule.issue,
      record: rule.number,
      current: rule.existing,
      destination: rule.destination,
      action: rule.existing ? "Test the existing rule before changing it." : "Test the proposed destination before import."
    };
  }
  if (live?.has(k)) {
    if (!live.exactPaths?.has(r.path)) return manual("Live path spelling differs");
    return { status: "live", reason: "Present in live list", action: "Confirm this page is staying at the same address." };
  }
  if (k === "/") return manual("Store home page");
  return { status: "gap", reason: "No matching source or live path", action: "Check whether it stays, moves or retires. Add a rule only for a relevant replacement." };
}
function coverageReport(performance, report, live = null) {
  if (!report.sources) throw Error("Run the map check with coverage enabled.");
  const breakdown = Object.fromEntries(Object.keys(coverageLabels).map((k) => [k, { rows: 0, clicks: 0 }]));
  const rows = performance.pages.map((page) => {
    const out = { ...page, ...classify2(page, report, live) };
    breakdown[out.status].rows++;
    breakdown[out.status].clicks += page.clicks;
    return out;
  });
  rows.sort((a, b) => b.clicks - a.clicks || a.n - b.n);
  return { total: performance.total, rows, breakdown };
}

// cli.mjs
function content(file) {
  const st = statSync(file);
  if (!st.isFile() || st.size > MAX_BYTES) throw Error("Provide a regular CSV or TSV file up to 16 MiB.");
  return readFileSync(file, "utf8");
}
function load(file, role, pages = false) {
  if (!file) return pages ? null : [];
  return readTable(content(file), role, pages);
}
function current(file) {
  const rows = load(file, "Current redirects");
  const bad = rows.find((r) => r.malformed || !/^\/(?!\/)/.test(r.from) || !r.to);
  if (bad) throw Error("Check record " + bad.n + " in Current redirects. Provide the original Shopify export.");
  return rows;
}
function markdown(r, issues) {
  const totals = {};
  for (const { issue } of issues) totals[issue] = (totals[issue] || 0) + 1;
  const table = Object.entries(totals).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const { counts: c } = r;
  return [
    "## RedirectSift review",
    "",
    "Proposed redirects \xB7 " + r.rows.length + "  \nExisting rules \xB7 " + r.existing + "  \nSupplied live paths \xB7 " + r.live,
    "",
    "**" + (c.hold + c.review) + (c.hold + c.review === 1 ? " needs" : " need") + " a decision.** " + c.ready + " direct, " + c.chain + (c.chain === 1 ? " chain" : " chains") + " to shorten, " + c.skip + " repeated.",
    "",
    ...table.length ? ["| Reason | Rows |", "| --- | ---: |", ...table.map(([i, num]) => "| " + i + " | " + num + " |"), ""] : [],
    "Static file check only. Verify live status codes and final pages separately."
  ].join("\n");
}
var names2 = { wrong: "Wrong page", broken: "Failed", review: "Review", missing: "No result", pass: "Matched" };
function compare(file, v) {
  const matched = compareMap(content(file), content(v.crawl), { from: v.from, to: v.to });
  const { rows, observed, counts, extra, invalid } = matched, total = rows.length;
  const issues = rows.filter((r) => r.status !== "pass").map(({ n, status: status2, reason }) => ({ row: n, status: status2, reason }));
  const summary = counts.pass + " of " + total + " planned redirects matched.";
  const quality = observed + " crawl records \xB7 " + extra + " outside the plan \xB7 " + invalid + " invalid start addresses.";
  if (v.json) {
    console.log(JSON.stringify({ total, observed, counts, extra, invalid, issues }, null, 2));
  } else if (v.markdown) {
    console.log([
      "## RedirectSift comparison",
      "",
      "**" + summary + "** " + quality,
      "",
      "| Outcome | Planned rows |",
      "| --- | ---: |",
      ...Object.entries(names2).map(([outcome, title]) => "| " + title + " | " + counts[outcome] + " |"),
      "",
      "Checked the supplied files only. Confirm that the pages contain the intended content."
    ].join("\n"));
  } else {
    console.log("RedirectSift / " + summary);
    console.log(quality);
    console.log(Object.entries(names2).map(([id, label]) => counts[id] + " " + label).join(" | "));
    for (const issue of issues.slice(0, 40)) console.log("Row " + issue.row + " [" + names2[issue.status] + "] " + issue.reason);
    if (issues.length > 40) console.log("Showing the first 40 issues. Pass --json for the full list.");
    console.log("Compared files only. No live requests made.");
  }
  return issues.length || v.strict && (extra || invalid) ? 1 : 0;
}
function summarizeCoverage(report) {
  const { rows, total: clicks, breakdown } = report;
  const attention = rows.filter((r) => r.status === "gap" || r.status === "review");
  const issues = attention.map(({ n, status: status2, reason, clicks: clicks2 }) => ({ row: n, status: status2, clicks: clicks2, reason }));
  return { pages: rows.length, clicks, breakdown, issues };
}
function searchSummary(stats, markdown2 = false) {
  const { pages, clicks, breakdown, issues } = stats;
  const table = Object.entries(coverageLabels).map(([k, label]) => ({ label, ...breakdown[k] }));
  const title = clicks + " historical clicks across " + pages + (pages === 1 ? " page" : " pages") + ".";
  const note = "Unlisted pages may be staying in place. Historical clicks are not a loss estimate.";
  if (markdown2) return [
    "## Search Console coverage",
    "",
    title,
    "",
    "| Evidence | Pages | Clicks |",
    "| --- | ---: | ---: |",
    ...table.map((r) => "| " + r.label + " | " + r.rows + " | " + r.clicks + " |"),
    "",
    note
  ].join("\n");
  return [
    "Search Console / " + title,
    ...table.map((r) => r.label + " \xB7 " + r.rows + " pages \xB7 " + r.clicks + " clicks"),
    ...issues.slice(0, 40).map((r) => "Pages record " + r.row + " [" + coverageLabels[r.status] + "] " + r.clicks + " clicks \xB7 " + r.reason),
    ...issues.length > 40 ? ["Showing the first 40 search issues. Pass --json for the full list."] : [],
    note
  ].join("\n");
}
function run() {
  const { values: v, positionals: args } = parseArgs({ allowPositionals: true, options: {
    pages: { type: "string" },
    crawl: { type: "string" },
    from: { type: "string" },
    to: { type: "string" },
    current: { type: "string" },
    live: { type: "string" },
    json: { type: "boolean" },
    markdown: { type: "boolean" },
    strict: { type: "boolean" },
    help: { type: "boolean", short: "h" }
  } });
  if (v.help || args.length !== 1) {
    console.log("Usage: redirectsift proposed.csv [--current existing.csv] [--live inventory.csv] [--pages search-pages.csv] [--json | --markdown] [--strict]\n       redirectsift approved.csv --crawl report.csv [--from origin] [--to origin] [--json | --markdown] [--strict]\nSee https://redirectsift.vercel.app/guide for formats. No network calls.");
    return v.help ? 0 : 2;
  }
  if (v.json && v.markdown) throw Error("Choose either --json or --markdown.");
  if (Object.values(v).includes("") || args[0] === "") throw Error("Missing input. Supply a value for each file or origin.");
  if (v.crawl) {
    if (v.current || v.live || v.pages) throw Error("Use --current, --live or --pages before import. Run --crawl separately after launch.");
    return compare(args[0], v);
  }
  if (v.from || v.to) throw Error("Use --from and --to only with --crawl.");
  const live = load(v.live, "Live URLs", true);
  const r = analyze(load(args[0], "Proposed redirects"), current(v.current), live, Boolean(v.pages));
  const coverage = v.pages ? summarizeCoverage(coverageReport(readPages(content(v.pages)), r, live)) : void 0;
  const issues = r.rows.filter((row) => row.status !== "ready").map(({ n, status: status2, issue, advice }) => ({ row: n, status: status2, issue, advice }));
  if (v.markdown) console.log(markdown(r, issues) + (coverage ? "\n\n" + searchSummary(coverage, true) : ""));
  else if (v.json) console.log(JSON.stringify({ total: r.rows.length, counts: r.counts, issues, coverage }, null, 2));
  else {
    console.log("RedirectSift / " + r.rows.length + " proposed \xB7 " + r.existing + " existing \xB7 " + r.live + " live paths");
    console.log(Object.entries(r.counts).map(([k, n]) => n + " " + k).join(" | "));
    for (const item of issues.slice(0, 40)) console.log("Row " + item.row + " [" + item.status + "] " + item.issue + " \u2014 " + item.advice);
    if (issues.length > 40) console.log("Showing the first 40 issues. Pass --json to list them all.");
    if (coverage) console.log(searchSummary(coverage));
    console.log("No live requests made. Check HTTP responses separately.");
  }
  return r.counts.hold || r.counts.review || v.strict && (issues.length || coverage?.issues.length) ? 1 : 0;
}
try {
  process.exitCode = run();
} catch (e) {
  console.error("RedirectSift: " + (e.code ? "Check input files and options (" + e.code + ")." : e.message));
  process.exitCode = 2;
}
