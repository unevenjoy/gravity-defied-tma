// Physics-only bundle of gravity-defied-web (GPL-2.0).
// Upstream: https://github.com/yurkagon/gravity-defied-web @ aad47d0019b7d8feb4d71d1bdbdc9f3a200e243a
// License: LICENSES/GPL-2.0.txt. See NOTICE.md.
// cpp.ts
function toBigInt(value) {
  if (typeof value === "bigint") {
    return value;
  }
  return BigInt(Math.trunc(value));
}
var INT_MAX = 2147483647;
var INT_MIN = -2147483648;
function toInt(value) {
  return Number(BigInt.asIntN(32, toBigInt(value)));
}
function abs(value) {
  return value < 0 ? -value : value;
}
function multiplyF16(a, b) {
  return toInt(toBigInt(a) * toBigInt(b) >> 16n);
}
function divideF16(a, b) {
  return toInt((toBigInt(a) << 32n) / toBigInt(b) >> 16n);
}
function roundfToInt(value) {
  const rounded = Math.round(Math.abs(value));
  return value < 0 ? -rounded : rounded;
}

// GameLevel.ts
var GameLevel = class {
  minX = 0;
  maxX = 0;
  shadowStartXF16 = 0;
  shadowEndXF16 = 0;
  shadowProjectionYF16 = 0;
  shadowBlendF16 = 0;
  startPosX = 0;
  startPosY = 0;
  finishPosX = 13107200;
  startFlagPoint = 0;
  finishFlagPoint = 0;
  finishPosY = 0;
  pointsCount = 0;
  unusedLevelFlag = 0;
  pointPositions = [];
  constructor() {
    this.init();
  }
  init() {
    this.startPosX = 0;
    this.startPosY = 0;
    this.finishPosX = 13107200;
    this.pointsCount = 0;
    this.unusedLevelFlag = 0;
  }
  setStartAndFinishPositions(var1, var2, var3, var4) {
    this.startPosX = var1 << 16 >> 3;
    this.startPosY = var2 << 16 >> 3;
    this.finishPosX = var3 << 16 >> 3;
    this.finishPosY = var4 << 16 >> 3;
  }
  getStartPosX() {
    return this.startPosX << 3 >> 16;
  }
  getStartPosY() {
    return this.startPosY << 3 >> 16;
  }
  getFinishPosX() {
    return this.finishPosX << 3 >> 16;
  }
  getFinishPosY() {
    return this.finishPosY << 3 >> 16;
  }
  getPointX(pointNo) {
    return this.pointPositions[pointNo][0] << 3 >> 16;
  }
  getPointY(pointNo) {
    return this.pointPositions[pointNo][1] << 3 >> 16;
  }
  getProgressF16(var1) {
    const var2 = var1 - this.pointPositions[this.startFlagPoint][0];
    const var3 = this.pointPositions[this.finishFlagPoint][0] - this.pointPositions[this.startFlagPoint][0];
    return abs(var3) >= 3 && var2 <= var3 ? divideF16(var2, var3) : 65536;
  }
  setMinMaxX(minX, maxX) {
    this.minX = minX << 16 >> 3;
    this.maxX = maxX << 16 >> 3;
  }
  setShadowProjectionRange(var1, var2) {
    this.shadowStartXF16 = var1 >> 1;
    this.shadowEndXF16 = var2 >> 1;
  }
  setShadowProjectionState(var1, var2, var3) {
    this.shadowStartXF16 = var1;
    this.shadowEndXF16 = var2;
    this.shadowProjectionYF16 = var3;
  }
  renderShadow(gameCanvas, var2, var3) {
    if (var3 <= this.pointsCount - 1) {
      let var4 = this.shadowProjectionYF16 - (this.pointPositions[var2][1] + this.pointPositions[var3 + 1][1] >> 1) < 0 ? 0 : this.shadowProjectionYF16 - (this.pointPositions[var2][1] + this.pointPositions[var3 + 1][1] >> 1);
      if (this.shadowProjectionYF16 <= this.pointPositions[var2][1] || this.shadowProjectionYF16 <= this.pointPositions[var3 + 1][1]) {
        var4 = var4 < 327680 ? var4 : 327680;
      }
      this.shadowBlendF16 = multiplyF16(this.shadowBlendF16, 49152) + multiplyF16(var4, 16384);
      if (this.shadowBlendF16 <= 557056) {
        const var5 = multiplyF16(1638400, this.shadowBlendF16) >> 16;
        gameCanvas.setColor(var5, var5, var5);
        let var6 = this.pointPositions[var2][0] - this.pointPositions[var2 + 1][0];
        let var8 = divideF16(this.pointPositions[var2][1] - this.pointPositions[var2 + 1][1], var6);
        let var9 = this.pointPositions[var2][1] - multiplyF16(this.pointPositions[var2][0], var8);
        const var10 = multiplyF16(this.shadowStartXF16, var8) + var9;
        var6 = this.pointPositions[var3][0] - this.pointPositions[var3 + 1][0];
        var8 = divideF16(this.pointPositions[var3][1] - this.pointPositions[var3 + 1][1], var6);
        var9 = this.pointPositions[var3][1] - multiplyF16(this.pointPositions[var3][0], var8);
        const var11 = multiplyF16(this.shadowEndXF16, var8) + var9;
        if (var2 === var3) {
          gameCanvas.drawLine(this.shadowStartXF16 << 3 >> 16, var10 + 65536 << 3 >> 16, this.shadowEndXF16 << 3 >> 16, var11 + 65536 << 3 >> 16);
          return;
        }
        gameCanvas.drawLine(
          this.shadowStartXF16 << 3 >> 16,
          var10 + 65536 << 3 >> 16,
          this.pointPositions[var2 + 1][0] << 3 >> 16,
          this.pointPositions[var2 + 1][1] + 65536 << 3 >> 16
        );
        for (let i = var2 + 1; i < var3; ++i) {
          gameCanvas.drawLine(
            this.pointPositions[i][0] << 3 >> 16,
            this.pointPositions[i][1] + 65536 << 3 >> 16,
            this.pointPositions[i + 1][0] << 3 >> 16,
            this.pointPositions[i + 1][1] + 65536 << 3 >> 16
          );
        }
        gameCanvas.drawLine(
          this.pointPositions[var3][0] << 3 >> 16,
          this.pointPositions[var3][1] + 65536 << 3 >> 16,
          this.shadowEndXF16 << 3 >> 16,
          var11 + 65536 << 3 >> 16
        );
      }
    }
  }
  renderLevel3D(gameCanvas, xF16, yF16) {
    let var7 = 0;
    let var8 = 0;
    let lineNo = 0;
    for (lineNo = 0; lineNo < this.pointsCount - 1 && this.pointPositions[lineNo][0] <= this.minX; ++lineNo) {
    }
    if (lineNo > 0) {
      --lineNo;
    }
    let var9 = xF16 - this.pointPositions[lineNo][0];
    let var10 = yF16 + 3276800 - this.pointPositions[lineNo][1];
    let var11 = GamePhysics.getSmthLikeMaxAbs(var9, var10);
    var9 = divideF16(var9, var11 >> 1 >> 1);
    var10 = divideF16(var10, var11 >> 1 >> 1);
    gameCanvas.setColor(0, 170, 0);
    while (lineNo < this.pointsCount - 1) {
      const var4 = var9;
      const var5 = var10;
      var9 = xF16 - this.pointPositions[lineNo + 1][0];
      var10 = yF16 + 3276800 - this.pointPositions[lineNo + 1][1];
      var11 = GamePhysics.getSmthLikeMaxAbs(var9, var10);
      var9 = divideF16(var9, var11 >> 1 >> 1);
      var10 = divideF16(var10, var11 >> 1 >> 1);
      gameCanvas.drawLine(
        this.pointPositions[lineNo][0] + var4 << 3 >> 16,
        this.pointPositions[lineNo][1] + var5 << 3 >> 16,
        this.pointPositions[lineNo + 1][0] + var9 << 3 >> 16,
        this.pointPositions[lineNo + 1][1] + var10 << 3 >> 16
      );
      gameCanvas.drawLine(
        this.pointPositions[lineNo][0] << 3 >> 16,
        this.pointPositions[lineNo][1] << 3 >> 16,
        this.pointPositions[lineNo][0] + var4 << 3 >> 16,
        this.pointPositions[lineNo][1] + var5 << 3 >> 16
      );
      if (lineNo > 1) {
        if (this.pointPositions[lineNo][0] > this.shadowStartXF16 && var7 === 0) {
          var7 = lineNo - 1;
        }
        if (this.pointPositions[lineNo][0] > this.shadowEndXF16 && var8 === 0) {
          var8 = lineNo - 1;
        }
      }
      if (this.startFlagPoint === lineNo) {
        gameCanvas.renderStartFlag(
          this.pointPositions[this.startFlagPoint][0] + var4 << 3 >> 16,
          this.pointPositions[this.startFlagPoint][1] + var5 << 3 >> 16
        );
        gameCanvas.setColor(0, 170, 0);
      }
      if (this.finishFlagPoint === lineNo) {
        gameCanvas.renderFinishFlag(
          this.pointPositions[this.finishFlagPoint][0] + var4 << 3 >> 16,
          this.pointPositions[this.finishFlagPoint][1] + var5 << 3 >> 16
        );
        gameCanvas.setColor(0, 170, 0);
      }
      if (this.pointPositions[lineNo][0] > this.maxX) {
        break;
      }
      ++lineNo;
    }
    gameCanvas.drawLine(
      this.pointPositions[this.pointsCount - 1][0] << 3 >> 16,
      this.pointPositions[this.pointsCount - 1][1] << 3 >> 16,
      this.pointPositions[this.pointsCount - 1][0] + var9 << 3 >> 16,
      this.pointPositions[this.pointsCount - 1][1] + var10 << 3 >> 16
    );
    if (LevelLoader.isEnabledShadows) {
      this.renderShadow(gameCanvas, var7, var8);
    }
  }
  renderTrackNearestGreenLine(gameCanvas) {
    let pointNo = 0;
    for (pointNo = 0; pointNo < this.pointsCount - 1 && this.pointPositions[pointNo][0] <= this.minX; ++pointNo) {
    }
    if (pointNo > 0) {
      --pointNo;
    }
    while (pointNo < this.pointsCount - 1) {
      gameCanvas.drawLine(
        this.pointPositions[pointNo][0] << 3 >> 16,
        this.pointPositions[pointNo][1] << 3 >> 16,
        this.pointPositions[pointNo + 1][0] << 3 >> 16,
        this.pointPositions[pointNo + 1][1] << 3 >> 16
      );
      if (this.startFlagPoint === pointNo) {
        gameCanvas.renderStartFlag(
          this.pointPositions[this.startFlagPoint][0] << 3 >> 16,
          this.pointPositions[this.startFlagPoint][1] << 3 >> 16
        );
        gameCanvas.setColor(0, 255, 0);
      }
      if (this.finishFlagPoint === pointNo) {
        gameCanvas.renderFinishFlag(
          this.pointPositions[this.finishFlagPoint][0] << 3 >> 16,
          this.pointPositions[this.finishFlagPoint][1] << 3 >> 16
        );
        gameCanvas.setColor(0, 255, 0);
      }
      if (this.pointPositions[pointNo][0] > this.maxX) {
        break;
      }
      ++pointNo;
    }
  }
  addPointSimple(var1, var2) {
    this.addPoint(var1 << 16 >> 3, var2 << 16 >> 3);
  }
  addPoint(x, y) {
    if (this.pointPositions.length === 0 || this.pointPositions.length <= this.pointsCount) {
      let var3 = 100;
      if (this.pointPositions.length !== 0) {
        var3 = var3 < this.pointPositions.length + 30 ? this.pointPositions.length + 30 : var3;
      }
      const resized = new Array(var3);
      for (let i = 0; i < var3; ++i) {
        resized[i] = i < this.pointPositions.length ? this.pointPositions[i] : [0, 0];
      }
      this.pointPositions = resized;
    }
    if (this.pointsCount === 0 || this.pointPositions[this.pointsCount - 1][0] < x) {
      this.pointPositions[this.pointsCount][0] = x;
      this.pointPositions[this.pointsCount][1] = y;
      ++this.pointsCount;
    }
  }
  load(inStream) {
    this.init();
    const c = inStream.readInt8();
    if (c === 50) {
      inStream.readBytes(20);
    }
    this.finishFlagPoint = 0;
    this.startFlagPoint = 0;
    this.startPosX = inStream.readInt32(true);
    this.startPosY = inStream.readInt32(true);
    this.finishPosX = inStream.readInt32(true);
    this.finishPosY = inStream.readInt32(true);
    const pointsCount = inStream.readInt16(true);
    let pointX = inStream.readInt32(true);
    let pointY = inStream.readInt32(true);
    let offsetX = pointX;
    let offsetY = pointY;
    this.addPointSimple(pointX, pointY);
    for (let i = 1; i < pointsCount; ++i) {
      const modeOrDx = inStream.readInt8();
      if (modeOrDx === -1) {
        offsetY = 0;
        offsetX = 0;
        pointX = inStream.readInt32(true);
        pointY = inStream.readInt32(true);
      } else {
        pointX = modeOrDx;
        pointY = inStream.readInt8();
      }
      offsetX += pointX;
      offsetY += pointY;
      this.addPointSimple(offsetX, offsetY);
    }
  }
};

// utils/FileStream.ts
var FileStream = class _FileStream {
  view;
  bytes;
  pos = 0;
  constructor(buffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }
  static async fromUrl(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load ${url}: ${response.status} ${response.statusText}`);
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error(`Loaded empty resource from ${url}`);
    }
    return new _FileStream(buffer);
  }
  isOpen() {
    return true;
  }
  setPos(pos) {
    this.pos = pos;
  }
  getPos() {
    return this.pos;
  }
  readInt8() {
    const value = this.view.getInt8(this.pos);
    this.pos += 1;
    return value;
  }
  readInt16(swapEndianness = false) {
    this.assertCanRead(2);
    const value = this.view.getInt16(this.pos, !swapEndianness);
    this.pos += 2;
    return value;
  }
  readInt32(swapEndianness = false) {
    this.assertCanRead(4);
    const value = this.view.getInt32(this.pos, !swapEndianness);
    this.pos += 4;
    return value;
  }
  readBytes(length) {
    this.assertCanRead(length);
    const value = this.bytes.slice(this.pos, this.pos + length);
    this.pos += length;
    return value;
  }
  assertCanRead(length) {
    if (this.pos + length > this.view.byteLength) {
      throw new Error(`Unexpected end of stream at ${this.pos}, wanted ${length} more bytes, size=${this.view.byteLength}`);
    }
  }
};

// LevelLoader.ts
var LevelLoader = class _LevelLoader {
  static shapeIndex0 = 0;
  static shapeIndex1 = 1;
  static shapeIndex2 = 2;
  static collisionResult0 = 0;
  static collisionResult1 = 1;
  static isEnabledPerspective = true;
  static isEnabledShadows = true;
  edgeNormalsF16 = [];
  outerCollisionRadiusSqByShape = [0, 0, 0];
  innerCollisionRadiusSqByShape = [0, 0, 0];
  static levelOffsetInFile = [[], [], []];
  edgeNormalsCapacity = 0;
  static visibleStartPointIndex = 0;
  static visibleEndPointIndex = 0;
  static visibleStartPointX = 0;
  static visibleEndPointX = 0;
  levelFileStream;
  gameLevel = null;
  currentLeagueIndex = 0;
  currentTrackIndex = -1;
  levelNames = [[], [], []];
  startPosXF16 = 0;
  startPosYF16 = 0;
  maxTrackPointX = 0;
  collisionNormalXF16 = 0;
  collisionNormalYF16 = 0;
  static async create(levelsMrgUrl) {
    const levelFileStream = await FileStream.fromUrl(levelsMrgUrl);
    return new _LevelLoader(levelFileStream);
  }
  constructor(levelFileStream) {
    for (let i = 0; i < 3; ++i) {
      const var1 = GamePhysics.const175_1_half[i] + 19660 >> 1;
      const var2 = GamePhysics.const175_1_half[i] - 19660 >> 1;
      this.outerCollisionRadiusSqByShape[i] = multiplyF16(var1, var1);
      this.innerCollisionRadiusSqByShape[i] = multiplyF16(var2, var2);
    }
    this.levelFileStream = levelFileStream;
    this.loadLevels();
    this.loadNextLevel();
  }
  loadLevels() {
    const var4 = [0, 0, 0];
    const decoder = new TextDecoder("ascii");
    for (let league = 0; league < 3; ++league) {
      var4[league] = this.levelFileStream.readInt32(true);
      _LevelLoader.levelOffsetInFile[league] = new Array(var4[league]);
      this.levelNames[league] = new Array(var4[league]);
      for (let levelNo = 0; levelNo < var4[league]; ++levelNo) {
        const var7 = this.levelFileStream.readInt32(true);
        _LevelLoader.levelOffsetInFile[league][levelNo] = var7;
        const raw = new Uint8Array(40);
        let zeroIndex = 40;
        for (let var8 = 0; var8 < 40; ++var8) {
          raw[var8] = this.levelFileStream.readInt8();
          if (raw[var8] === 0) {
            zeroIndex = var8;
            break;
          }
        }
        const s = decoder.decode(raw.slice(0, zeroIndex)).replaceAll("_", " ");
        this.levelNames[league][levelNo] = s;
      }
    }
  }
  getName(league, level) {
    return league < 3 && level < this.levelNames[league].length ? this.levelNames[league][level] : "---";
  }
  loadNextLevel() {
    this.loadLevel(this.currentLeagueIndex, this.currentTrackIndex + 1);
  }
  loadLevel(var1, var2) {
    this.currentLeagueIndex = var1;
    this.currentTrackIndex = var2;
    if (this.currentTrackIndex >= this.levelNames[this.currentLeagueIndex].length) {
      this.currentTrackIndex = 0;
    }
    this.readLevelFromArchive(this.currentLeagueIndex + 1, this.currentTrackIndex + 1);
    return this.currentTrackIndex;
  }
  readLevelFromArchive(var1, var2) {
    this.levelFileStream.setPos(_LevelLoader.levelOffsetInFile[var1 - 1][var2 - 1]);
    if (this.gameLevel === null) {
      this.gameLevel = new GameLevel();
    }
    this.gameLevel.load(this.levelFileStream);
    this.prepareLevelGeometry(this.gameLevel);
  }
  cacheStartPosition(var1) {
    void var1;
    if (this.gameLevel === null) {
      return;
    }
    this.startPosXF16 = this.gameLevel.startPosX << 1;
    this.startPosYF16 = this.gameLevel.startPosY << 1;
  }
  getFinishX() {
    if (this.gameLevel === null) {
      return 0;
    }
    return this.gameLevel.pointPositions[this.gameLevel.finishFlagPoint][0] << 1;
  }
  getStartX() {
    if (this.gameLevel === null) {
      return 0;
    }
    return this.gameLevel.pointPositions[this.gameLevel.startFlagPoint][0] << 1;
  }
  getStartPosX() {
    return this.gameLevel === null ? 0 : this.gameLevel.startPosX << 1;
  }
  getStartPosY() {
    return this.gameLevel === null ? 0 : this.gameLevel.startPosY << 1;
  }
  getProgressF16(var1) {
    return this.gameLevel === null ? 0 : this.gameLevel.getProgressF16(var1 >> 1);
  }
  prepareLevelGeometry(gameLevel) {
    this.maxTrackPointX = INT_MIN;
    this.gameLevel = gameLevel;
    const var2 = gameLevel.pointsCount;
    if (this.edgeNormalsF16.length === 0 || this.edgeNormalsCapacity < var2) {
      this.edgeNormalsCapacity = var2 < 100 ? 100 : var2;
      this.edgeNormalsF16 = new Array(this.edgeNormalsCapacity);
      for (let i = 0; i < this.edgeNormalsCapacity; ++i) {
        this.edgeNormalsF16[i] = [0, 0];
      }
    }
    _LevelLoader.visibleStartPointIndex = 0;
    _LevelLoader.visibleEndPointIndex = 0;
    _LevelLoader.visibleStartPointX = gameLevel.pointPositions[_LevelLoader.visibleStartPointIndex][0];
    _LevelLoader.visibleEndPointX = gameLevel.pointPositions[_LevelLoader.visibleEndPointIndex][0];
    for (let var3 = 0; var3 < var2; ++var3) {
      const var4 = gameLevel.pointPositions[(var3 + 1) % var2][0] - gameLevel.pointPositions[var3][0];
      const var5 = gameLevel.pointPositions[(var3 + 1) % var2][1] - gameLevel.pointPositions[var3][1];
      if (var3 !== 0 && var3 !== var2 - 1) {
        this.maxTrackPointX = this.maxTrackPointX < gameLevel.pointPositions[var3][0] ? gameLevel.pointPositions[var3][0] : this.maxTrackPointX;
      }
      const var6 = -var5;
      const var8 = GamePhysics.getSmthLikeMaxAbs(var6, var4);
      this.edgeNormalsF16[var3][0] = divideF16(var6, var8);
      this.edgeNormalsF16[var3][1] = divideF16(var4, var8);
      if (gameLevel.startFlagPoint === 0 && gameLevel.pointPositions[var3][0] > gameLevel.startPosX) {
        gameLevel.startFlagPoint = var3 + 1;
      }
      if (gameLevel.finishFlagPoint === 0 && gameLevel.pointPositions[var3][0] > gameLevel.finishPosX) {
        gameLevel.finishFlagPoint = var3;
      }
    }
    _LevelLoader.visibleStartPointIndex = 0;
    _LevelLoader.visibleEndPointIndex = 0;
    _LevelLoader.visibleStartPointX = 0;
    _LevelLoader.visibleEndPointX = 0;
  }
  setMinMaxX(minX, maxX) {
    this.gameLevel?.setMinMaxX(minX, maxX);
  }
  renderLevel3D(gameCanvas, xF16, yF16) {
    if (this.gameLevel === null) {
      return;
    }
    gameCanvas.setColor(0, 170, 0);
    xF16 >>= 1;
    yF16 >>= 1;
    this.gameLevel.renderLevel3D(gameCanvas, xF16, yF16);
  }
  renderTrackNearestLine(canvas) {
    if (this.gameLevel === null) {
      return;
    }
    canvas.setColor(0, 255, 0);
    this.gameLevel.renderTrackNearestGreenLine(canvas);
  }
  updateVisiblePointRange(var1, var2, var3) {
    if (this.gameLevel === null) {
      return;
    }
    this.gameLevel.setShadowProjectionState(var1 + 98304 >> 1, var2 - 98304 >> 1, var3 >> 1);
    var2 >>= 1;
    var1 >>= 1;
    _LevelLoader.visibleEndPointIndex = _LevelLoader.visibleEndPointIndex < this.gameLevel.pointsCount - 1 ? _LevelLoader.visibleEndPointIndex : this.gameLevel.pointsCount - 1;
    _LevelLoader.visibleStartPointIndex = _LevelLoader.visibleStartPointIndex < 0 ? 0 : _LevelLoader.visibleStartPointIndex;
    if (var2 > _LevelLoader.visibleEndPointX) {
      while (_LevelLoader.visibleEndPointIndex < this.gameLevel.pointsCount - 1 && var2 > this.gameLevel.pointPositions[++_LevelLoader.visibleEndPointIndex][0]) {
      }
    } else if (var1 < _LevelLoader.visibleStartPointX) {
      while (_LevelLoader.visibleStartPointIndex > 0 && var1 < this.gameLevel.pointPositions[--_LevelLoader.visibleStartPointIndex][0]) {
      }
    } else {
      while (_LevelLoader.visibleStartPointIndex < this.gameLevel.pointsCount && var1 > this.gameLevel.pointPositions[++_LevelLoader.visibleStartPointIndex][0]) {
      }
      if (_LevelLoader.visibleStartPointIndex > 0) {
        --_LevelLoader.visibleStartPointIndex;
      }
      while (_LevelLoader.visibleEndPointIndex > 0 && var2 < this.gameLevel.pointPositions[--_LevelLoader.visibleEndPointIndex][0]) {
      }
      _LevelLoader.visibleEndPointIndex = _LevelLoader.visibleEndPointIndex + 1 < this.gameLevel.pointsCount - 1 ? _LevelLoader.visibleEndPointIndex + 1 : this.gameLevel.pointsCount - 1;
    }
    _LevelLoader.visibleStartPointX = this.gameLevel.pointPositions[_LevelLoader.visibleStartPointIndex][0];
    _LevelLoader.visibleEndPointX = this.gameLevel.pointPositions[_LevelLoader.visibleEndPointIndex][0];
  }
  detectCollision(var1, var2) {
    if (this.gameLevel === null) {
      return 2;
    }
    let var16 = 0;
    let var17 = 2;
    const var18 = var1.xF16 >> 1;
    let var19 = var1.yF16 >> 1;
    if (_LevelLoader.isEnabledPerspective) {
      var19 -= 65536;
    }
    let var20 = 0;
    let var21 = 0;
    for (let var22 = _LevelLoader.visibleStartPointIndex; var22 < _LevelLoader.visibleEndPointIndex; ++var22) {
      let var4 = this.gameLevel.pointPositions[var22][0];
      let var5 = this.gameLevel.pointPositions[var22][1];
      let var6 = this.gameLevel.pointPositions[var22 + 1][0];
      const var7 = this.gameLevel.pointPositions[var22 + 1][1];
      if (var18 - this.outerCollisionRadiusSqByShape[var2] <= var6 && var18 + this.outerCollisionRadiusSqByShape[var2] >= var4) {
        let var8 = var4 - var6;
        let var9 = var5 - var7;
        const var10 = multiplyF16(var8, var8) + multiplyF16(var9, var9);
        const var11 = multiplyF16(var18 - var4, -var8) + multiplyF16(var19 - var5, -var9);
        let var12;
        if (abs(var10) >= 3) {
          var12 = divideF16(var11, var10);
        } else {
          var12 = (var11 > 0 ? 1 : -1) * (var10 > 0 ? 1 : -1) * INT_MAX;
        }
        if (var12 < 0) {
          var12 = 0;
        }
        if (var12 > 65536) {
          var12 = 65536;
        }
        const var13 = var4 + multiplyF16(var12, -var8);
        const var14 = var5 + multiplyF16(var12, -var9);
        var8 = var18 - var13;
        var9 = var19 - var14;
        let var3;
        const var23 = BigInt(multiplyF16(var8, var8)) + BigInt(multiplyF16(var9, var9));
        if (var23 < BigInt(this.outerCollisionRadiusSqByShape[var2])) {
          if (var23 >= BigInt(this.innerCollisionRadiusSqByShape[var2])) {
            var3 = 1;
          } else {
            var3 = 0;
          }
        } else {
          var3 = 2;
        }
        if (var3 === 0 && multiplyF16(this.edgeNormalsF16[var22][0], var1.velocityXF16) + multiplyF16(this.edgeNormalsF16[var22][1], var1.velocityYF16) < 0) {
          this.collisionNormalXF16 = this.edgeNormalsF16[var22][0];
          this.collisionNormalYF16 = this.edgeNormalsF16[var22][1];
          return 0;
        }
        if (var3 === 1 && multiplyF16(this.edgeNormalsF16[var22][0], var1.velocityXF16) + multiplyF16(this.edgeNormalsF16[var22][1], var1.velocityYF16) < 0) {
          ++var16;
          var17 = 1;
          if (var16 === 1) {
            var20 = this.edgeNormalsF16[var22][0];
            var21 = this.edgeNormalsF16[var22][1];
          } else {
            var20 += this.edgeNormalsF16[var22][0];
            var21 += this.edgeNormalsF16[var22][1];
          }
        }
      }
    }
    if (var17 === 1) {
      if (multiplyF16(var20, var1.velocityXF16) + multiplyF16(var21, var1.velocityYF16) >= 0) {
        return 2;
      }
      this.collisionNormalXF16 = var20;
      this.collisionNormalYF16 = var21;
    }
    return var17;
  }
};

// MathF16.ts
var MathF16 = class _MathF16 {
  static PiHalfF16 = 102944;
  static PiF16 = 205887;
  static divideF16(a, b) {
    return divideF16(a, b);
  }
  static atanF16(angle) {
    return roundfToInt(Math.atan(angle / 65535) * 65536);
  }
  static sinF16(angle) {
    return roundfToInt(Math.sin(angle / 65535) * 65536);
  }
  static cosF16(angle) {
    return _MathF16.sinF16(_MathF16.PiHalfF16 - angle);
  }
  static atan2F16(dx, dy) {
    if (abs(dy) < 3) {
      return (dx > 0 ? 1 : -1) * _MathF16.PiHalfF16;
    }
    const atanVal = _MathF16.atanF16(_MathF16.divideF16(dx, dy));
    if (dx > 0) {
      return dy > 0 ? atanVal : _MathF16.PiF16 + atanVal;
    }
    return dy > 0 ? atanVal : atanVal - _MathF16.PiF16;
  }
};

// Micro.ts
var Micro = class {
  static isInGameMenu = false;
};

// TimerOrMotoPartOrMenuElem.ts
var TimerOrMotoPartOrMenuElem = class {
  xF16 = 0;
  yF16 = 0;
  angleF16 = 0;
  velocityXF16 = 0;
  velocityYF16 = 0;
  angularVelocityF16 = 0;
  forceXF16 = 0;
  forceYF16 = 0;
  torqueF16 = 0;
  timerNo = 0;
  micro = null;
  resetState() {
    this.xF16 = 0;
    this.yF16 = 0;
    this.angleF16 = 0;
    this.velocityXF16 = 0;
    this.velocityYF16 = 0;
    this.angularVelocityF16 = 0;
    this.forceXF16 = 0;
    this.forceYF16 = 0;
    this.torqueF16 = 0;
  }
};

// class_10.ts
var class_10 = class {
  unusedBool = true;
  collisionRadiusF16 = 0;
  collisionShapeIndex = 0;
  inverseMassF16 = 0;
  angularForceFactorF16 = 0;
  motoComponents = new Array(6);
  constructor() {
    for (let var1 = 0; var1 < 6; ++var1) {
      this.motoComponents[var1] = new TimerOrMotoPartOrMenuElem();
    }
    this.reset();
  }
  reset() {
    this.collisionRadiusF16 = 0;
    this.inverseMassF16 = 0;
    this.angularForceFactorF16 = 0;
    this.unusedBool = true;
    for (let i = 0; i < 6; ++i) {
      this.motoComponents[i].resetState();
    }
  }
};

// GameCanvas.ts
var GameCanvas = class {
  static advanceFlagAnimation() {
  }
};

// GamePhysics.ts
function max3(a, b, c) {
  return Math.max(a, b, c);
}
function min3(a, b, c) {
  return Math.min(a, b, c);
}
var GamePhysics = class _GamePhysics {
  index01 = 0;
  index10 = 1;
  collisionBodyIndex = -1;
  constraints = [];
  wheelTorqueF16 = 0;
  levelLoader;
  collisionNormalXF16 = 0;
  collisionNormalYF16 = 0;
  isCrashed = false;
  isRiderDown = false;
  riderPoseBlendF16 = 32768;
  leanStepF16 = 3276;
  rotationSpeedF16 = 0;
  unusedFlag42 = false;
  motoComponents = new Array(6);
  unusedCounter44 = 0;
  isInputAcceleration = false;
  isInputBreak = false;
  isInputBack = false;
  isInputForward = false;
  isInputUp = false;
  isInputDown = false;
  isInputLeft = false;
  isInputRight = false;
  finishTriggerLatched = false;
  isEnableLookAhead = true;
  camShiftX = 0;
  camShiftY = 0;
  lookAheadClampF16 = 655360;
  hardcodedArr1 = [[183500, -52428], [262144, -163840], [406323, -65536], [445644, -39321], [235929, 39321], [16384, -144179], [13107, -78643], [288358, 81920]];
  hardcodedArr2 = [[190054, -111411], [308019, -235929], [334233, -114688], [393216, -58982], [262144, 98304], [65536, -124518], [13107, -78643], [288358, 81920]];
  hardcodedArr3 = [[157286, 13107], [294912, -13107], [367001, 91750], [406323, 190054], [347340, 72089], [39321, -98304], [13107, -52428], [294912, 81920]];
  hardcodedArr4 = [[183500, -39321], [262144, -131072], [393216, -65536], [458752, -39321], [294912, 6553], [16384, -144179], [13107, -78643], [288358, 85196]];
  hardcodedArr5 = [[190054, -91750], [255590, -235929], [334233, -114688], [393216, -42598], [301465, 6553], [65536, -78643], [13107, -78643], [288358, 85196]];
  hardcodedArr6 = [[157286, 13107], [294912, -13107], [367001, 104857], [406323, 176947], [347340, 72089], [39321, -98304], [13107, -52428], [288358, 85196]];
  riderPoseBlendTable;
  static physicsStepCount = 0;
  static gravityForceF16 = 0;
  static tireGripF16 = 0;
  static tireDampingF16 = 0;
  static tireAngularDampingF16 = 0;
  static motoParam1 = 0;
  static motoParam2 = 0;
  static massScaleF16 = 0;
  static motoParam10 = 0;
  static constraintAngleF16 = 0;
  static const175_1_half = [114688, 65536, 32768];
  static motoParam3 = 0;
  static torqueDampingF16 = 0;
  static motoParam4 = 0;
  static motoParam5 = 0;
  static motoParam6 = 0;
  static motoParam7 = 0;
  static motoParam8 = 0;
  static motoParam9 = 0;
  bikeParts = [];
  unusedFlag41 = false;
  mode = 0;
  isRenderDriverWithSprites = false;
  isRenderMotoWithSprites = false;
  static curentMotoLeague = 0;
  isTrackFinished = false;
  isGenerateInputAI = false;
  constructor(levelLoader) {
    void this.leanStepF16;
    void this.unusedFlag42;
    void this.unusedCounter44;
    for (let var2 = 0; var2 < 6; ++var2) {
      this.motoComponents[var2] = new TimerOrMotoPartOrMenuElem();
    }
    this.riderPoseBlendTable = [[45875], [32768], [52428]];
    this.levelLoader = levelLoader;
    this.resetSmth(true);
    this.isGenerateInputAI = false;
    this.syncRenderStateFromSimulation();
    this.isCrashed = false;
  }
  getLoadedSpriteFlags() {
    if (this.isRenderDriverWithSprites && this.isRenderMotoWithSprites) {
      return 3;
    }
    if (this.isRenderMotoWithSprites) {
      return 1;
    }
    return this.isRenderDriverWithSprites ? 2 : 0;
  }
  applyLoadedSpriteFlags(var1) {
    this.isRenderDriverWithSprites = false;
    this.isRenderMotoWithSprites = false;
    if ((var1 & 2) !== 0) {
      this.isRenderDriverWithSprites = true;
    }
    if ((var1 & 1) !== 0) {
      this.isRenderMotoWithSprites = true;
    }
  }
  setMode(mode) {
    this.mode = mode;
    switch (mode) {
      case 1:
      default:
        _GamePhysics.physicsStepCount = 1310;
        _GamePhysics.gravityForceF16 = 1638400;
        this.setMotoLeague(1);
        this.resetSmth(true);
    }
  }
  setMotoLeague(league) {
    _GamePhysics.curentMotoLeague = league;
    _GamePhysics.tireGripF16 = 45875;
    _GamePhysics.tireDampingF16 = 13107;
    _GamePhysics.tireAngularDampingF16 = 39321;
    _GamePhysics.massScaleF16 = 1310720;
    _GamePhysics.constraintAngleF16 = 262144;
    _GamePhysics.torqueDampingF16 = 6553;
    switch (league) {
      case 0:
      default:
        _GamePhysics.motoParam1 = 19660;
        _GamePhysics.motoParam2 = 19660;
        _GamePhysics.motoParam3 = 1114112;
        _GamePhysics.motoParam4 = 52428800;
        _GamePhysics.motoParam5 = 3276800;
        _GamePhysics.motoParam6 = 327;
        _GamePhysics.motoParam7 = 0;
        _GamePhysics.motoParam8 = 32768;
        _GamePhysics.motoParam9 = 327680;
        _GamePhysics.motoParam10 = 19660800;
        break;
      case 1:
        _GamePhysics.motoParam1 = 32768;
        _GamePhysics.motoParam2 = 32768;
        _GamePhysics.motoParam3 = 1114112;
        _GamePhysics.motoParam4 = 65536e3;
        _GamePhysics.motoParam5 = 3276800;
        _GamePhysics.motoParam6 = 6553;
        _GamePhysics.motoParam7 = 26214;
        _GamePhysics.motoParam8 = 26214;
        _GamePhysics.motoParam9 = 327680;
        _GamePhysics.motoParam10 = 19660800;
        break;
      case 2:
        _GamePhysics.motoParam1 = 32768;
        _GamePhysics.motoParam2 = 32768;
        _GamePhysics.motoParam3 = 1310720;
        _GamePhysics.motoParam4 = 75366400;
        _GamePhysics.motoParam5 = 3473408;
        _GamePhysics.motoParam6 = 6553;
        _GamePhysics.motoParam7 = 26214;
        _GamePhysics.motoParam8 = 39321;
        _GamePhysics.motoParam9 = 327680;
        _GamePhysics.motoParam10 = 21626880;
        break;
      case 3:
        _GamePhysics.motoParam1 = 32768;
        _GamePhysics.motoParam2 = 32768;
        _GamePhysics.motoParam3 = 1441792;
        _GamePhysics.motoParam4 = 78643200;
        _GamePhysics.motoParam5 = 3538944;
        _GamePhysics.motoParam6 = 6553;
        _GamePhysics.motoParam7 = 26214;
        _GamePhysics.motoParam8 = 65536;
        _GamePhysics.motoParam9 = 1310720;
        _GamePhysics.motoParam10 = 21626880;
    }
    this.resetSmth(true);
  }
  resetSmth(unused) {
    void unused;
    this.unusedCounter44 = 0;
    this.initializeBikeState(this.levelLoader.getStartPosX(), this.levelLoader.getStartPosY());
    this.wheelTorqueF16 = 0;
    this.rotationSpeedF16 = 0;
    this.isCrashed = false;
    this.isRiderDown = false;
    this.finishTriggerLatched = false;
    this.isTrackFinished = false;
    this.isGenerateInputAI = false;
    this.unusedFlag41 = false;
    this.unusedFlag42 = false;
    this.levelLoader.gameLevel?.setShadowProjectionRange(
      this.bikeParts[2].motoComponents[5].xF16 + 98304 - _GamePhysics.const175_1_half[0],
      this.bikeParts[1].motoComponents[5].xF16 - 98304 + _GamePhysics.const175_1_half[0]
    );
  }
  applyPerspectiveOffset(var1) {
    const var2 = (var1 ? 65536 : -65536) << 1;
    for (let var3 = 0; var3 < 6; ++var3) {
      for (let var4 = 0; var4 < 6; ++var4) {
        this.bikeParts[var3].motoComponents[var4].yF16 += var2;
      }
    }
  }
  initializeBikeState(var1, var2) {
    if (this.bikeParts.length === 0) {
      this.bikeParts = new Array(6);
    }
    if (this.constraints.length === 0) {
      this.constraints = new Array(10);
    }
    let var4 = 0;
    let var5 = 0;
    let var6 = 0;
    let var7 = 0;
    for (let i = 0; i < 6; ++i) {
      let var8 = 0;
      switch (i) {
        case 0:
          var5 = 1;
          var4 = 360448;
          var6 = 0;
          var7 = 0;
          break;
        case 1:
          var5 = 0;
          var4 = 98304;
          var6 = 229376;
          var7 = 0;
          break;
        case 2:
          var5 = 0;
          var4 = 360448;
          var6 = -229376;
          var7 = 0;
          var8 = 21626;
          break;
        case 3:
          var5 = 1;
          var4 = 229376;
          var6 = 131072;
          var7 = 196608;
          break;
        case 4:
          var5 = 1;
          var4 = 229376;
          var6 = -131072;
          var7 = 196608;
          break;
        case 5:
          var5 = 2;
          var4 = 294912;
          var6 = 0;
          var7 = 327680;
      }
      if (!this.bikeParts[i]) {
        this.bikeParts[i] = new class_10();
      }
      this.bikeParts[i].reset();
      this.bikeParts[i].collisionRadiusF16 = _GamePhysics.const175_1_half[var5];
      this.bikeParts[i].collisionShapeIndex = var5;
      this.bikeParts[i].inverseMassF16 = multiplyF16(divideF16(65536, var4), _GamePhysics.massScaleF16);
      this.bikeParts[i].motoComponents[this.index01].xF16 = var1 + var6;
      this.bikeParts[i].motoComponents[this.index01].yF16 = var2 + var7;
      this.bikeParts[i].motoComponents[5].xF16 = var1 + var6;
      this.bikeParts[i].motoComponents[5].yF16 = var2 + var7;
      this.bikeParts[i].angularForceFactorF16 = var8;
    }
    for (let i = 0; i < 10; ++i) {
      if (!this.constraints[i]) {
        this.constraints[i] = new TimerOrMotoPartOrMenuElem();
      }
      this.constraints[i].resetState();
      this.constraints[i].xF16 = _GamePhysics.motoParam10;
      this.constraints[i].angleF16 = _GamePhysics.constraintAngleF16;
    }
    this.constraints[0].yF16 = 229376;
    this.constraints[1].yF16 = 229376;
    this.constraints[2].yF16 = 236293;
    this.constraints[3].yF16 = 236293;
    this.constraints[4].yF16 = 262144;
    this.constraints[5].yF16 = 219814;
    this.constraints[6].yF16 = 219814;
    this.constraints[7].yF16 = 185363;
    this.constraints[8].yF16 = 185363;
    this.constraints[9].yF16 = 327680;
    this.constraints[5].angleF16 = multiplyF16(_GamePhysics.constraintAngleF16, 45875);
    this.constraints[6].xF16 = multiplyF16(6553, _GamePhysics.motoParam10);
    this.constraints[5].xF16 = multiplyF16(6553, _GamePhysics.motoParam10);
    this.constraints[9].xF16 = multiplyF16(72089, _GamePhysics.motoParam10);
    this.constraints[8].xF16 = multiplyF16(72089, _GamePhysics.motoParam10);
    this.constraints[7].xF16 = multiplyF16(72089, _GamePhysics.motoParam10);
  }
  setRenderMinMaxX(minX, maxX) {
    this.levelLoader.setMinMaxX(minX, maxX);
  }
  processPointerReleased() {
    this.isInputUp = false;
    this.isInputDown = false;
    this.isInputRight = false;
    this.isInputLeft = false;
  }
  setInputDirection(var1, var2) {
    if (!this.isGenerateInputAI) {
      this.isInputUp = false;
      this.isInputDown = false;
      this.isInputRight = false;
      this.isInputLeft = false;
      if (var1 > 0) {
        this.isInputUp = true;
      } else if (var1 < 0) {
        this.isInputDown = true;
      }
      if (var2 > 0) {
        this.isInputRight = true;
        return;
      }
      if (var2 < 0) {
        this.isInputLeft = true;
      }
    }
  }
  enableGenerateInputAI() {
    this.resetSmth(true);
    this.isGenerateInputAI = true;
  }
  disableGenerateInputAI() {
    this.isGenerateInputAI = false;
  }
  setInputFromAI() {
    const var1 = this.bikeParts[1].motoComponents[this.index01].xF16 - this.bikeParts[2].motoComponents[this.index01].xF16;
    let var2 = this.bikeParts[1].motoComponents[this.index01].yF16 - this.bikeParts[2].motoComponents[this.index01].yF16;
    const var3 = _GamePhysics.getSmthLikeMaxAbs(var1, var2);
    var2 = divideF16(var2, var3);
    this.isInputBreak = false;
    if (var2 < 0) {
      this.isInputBack = true;
      this.isInputForward = false;
    } else if (var2 > 0) {
      this.isInputForward = true;
      this.isInputBack = false;
    }
    const var4 = (this.bikeParts[2].motoComponents[this.index01].yF16 - this.bikeParts[0].motoComponents[this.index01].yF16 > 0 ? 1 : -1) * (this.bikeParts[2].motoComponents[this.index01].velocityXF16 - this.bikeParts[0].motoComponents[this.index01].velocityXF16 > 0 ? 1 : -1) > 0;
    if ((!var4 || !this.isInputForward) && (var4 || !this.isInputBack)) {
      this.isInputAcceleration = false;
    } else {
      this.isInputAcceleration = true;
    }
  }
  updateBikeControl() {
    if (!this.isCrashed) {
      let var1 = this.bikeParts[1].motoComponents[this.index01].xF16 - this.bikeParts[2].motoComponents[this.index01].xF16;
      let var2 = this.bikeParts[1].motoComponents[this.index01].yF16 - this.bikeParts[2].motoComponents[this.index01].yF16;
      const var3 = _GamePhysics.getSmthLikeMaxAbs(var1, var2);
      var1 = divideF16(var1, var3);
      var2 = divideF16(var2, var3);
      if (this.isInputAcceleration && this.wheelTorqueF16 >= -_GamePhysics.motoParam4) {
        this.wheelTorqueF16 -= _GamePhysics.motoParam5;
      }
      if (this.isInputBreak) {
        this.wheelTorqueF16 = 0;
        this.bikeParts[1].motoComponents[this.index01].angularVelocityF16 = multiplyF16(this.bikeParts[1].motoComponents[this.index01].angularVelocityF16, 65536 - _GamePhysics.motoParam6);
        this.bikeParts[2].motoComponents[this.index01].angularVelocityF16 = multiplyF16(this.bikeParts[2].motoComponents[this.index01].angularVelocityF16, 65536 - _GamePhysics.motoParam6);
        if (this.bikeParts[1].motoComponents[this.index01].angularVelocityF16 < 6553) {
          this.bikeParts[1].motoComponents[this.index01].angularVelocityF16 = 0;
        }
        if (this.bikeParts[2].motoComponents[this.index01].angularVelocityF16 < 6553) {
          this.bikeParts[2].motoComponents[this.index01].angularVelocityF16 = 0;
        }
      }
      this.bikeParts[0].inverseMassF16 = multiplyF16(11915, _GamePhysics.massScaleF16);
      this.bikeParts[0].inverseMassF16 = multiplyF16(11915, _GamePhysics.massScaleF16);
      this.bikeParts[4].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
      this.bikeParts[3].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
      this.bikeParts[1].inverseMassF16 = multiplyF16(43690, _GamePhysics.massScaleF16);
      this.bikeParts[2].inverseMassF16 = multiplyF16(11915, _GamePhysics.massScaleF16);
      this.bikeParts[5].inverseMassF16 = multiplyF16(14563, _GamePhysics.massScaleF16);
      if (this.isInputBack) {
        this.bikeParts[0].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
        this.bikeParts[4].inverseMassF16 = multiplyF16(14563, _GamePhysics.massScaleF16);
        this.bikeParts[3].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
        this.bikeParts[1].inverseMassF16 = multiplyF16(43690, _GamePhysics.massScaleF16);
        this.bikeParts[2].inverseMassF16 = multiplyF16(10082, _GamePhysics.massScaleF16);
      } else if (this.isInputForward) {
        this.bikeParts[0].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
        this.bikeParts[4].inverseMassF16 = multiplyF16(18724, _GamePhysics.massScaleF16);
        this.bikeParts[3].inverseMassF16 = multiplyF16(14563, _GamePhysics.massScaleF16);
        this.bikeParts[1].inverseMassF16 = multiplyF16(26214, _GamePhysics.massScaleF16);
        this.bikeParts[2].inverseMassF16 = multiplyF16(11915, _GamePhysics.massScaleF16);
      }
      if (this.isInputBack || this.isInputForward) {
        const var4 = -var2;
        let var6;
        let var7;
        let var8;
        let var9;
        let var10;
        let var11;
        if (this.isInputBack && this.rotationSpeedF16 > -_GamePhysics.motoParam9) {
          var6 = 65536;
          if (this.rotationSpeedF16 < 0) {
            var6 = divideF16(_GamePhysics.motoParam9 - abs(this.rotationSpeedF16), _GamePhysics.motoParam9);
          }
          var7 = multiplyF16(_GamePhysics.motoParam8, var6);
          var8 = multiplyF16(var4, var7);
          var9 = multiplyF16(var1, var7);
          var10 = multiplyF16(var1, var7);
          var11 = multiplyF16(var2, var7);
          if (this.riderPoseBlendF16 > 32768) {
            this.riderPoseBlendF16 = this.riderPoseBlendF16 - 1638 < 0 ? 0 : this.riderPoseBlendF16 - 1638;
          } else {
            this.riderPoseBlendF16 = this.riderPoseBlendF16 - 3276 < 0 ? 0 : this.riderPoseBlendF16 - 3276;
          }
          this.bikeParts[4].motoComponents[this.index01].velocityXF16 -= var8;
          this.bikeParts[4].motoComponents[this.index01].velocityYF16 -= var9;
          this.bikeParts[3].motoComponents[this.index01].velocityXF16 += var8;
          this.bikeParts[3].motoComponents[this.index01].velocityYF16 += var9;
          this.bikeParts[5].motoComponents[this.index01].velocityXF16 -= var10;
          this.bikeParts[5].motoComponents[this.index01].velocityYF16 -= var11;
        }
        if (this.isInputForward && this.rotationSpeedF16 < _GamePhysics.motoParam9) {
          var6 = 65536;
          if (this.rotationSpeedF16 > 0) {
            var6 = divideF16(_GamePhysics.motoParam9 - this.rotationSpeedF16, _GamePhysics.motoParam9);
          }
          var7 = multiplyF16(_GamePhysics.motoParam8, var6);
          var8 = multiplyF16(var4, var7);
          var9 = multiplyF16(var1, var7);
          var10 = multiplyF16(var1, var7);
          var11 = multiplyF16(var2, var7);
          if (this.riderPoseBlendF16 > 32768) {
            this.riderPoseBlendF16 = this.riderPoseBlendF16 + 1638 < 65536 ? this.riderPoseBlendF16 + 1638 : 65536;
          } else {
            this.riderPoseBlendF16 = this.riderPoseBlendF16 + 3276 < 65536 ? this.riderPoseBlendF16 + 3276 : 65536;
          }
          this.bikeParts[4].motoComponents[this.index01].velocityXF16 += var8;
          this.bikeParts[4].motoComponents[this.index01].velocityYF16 += var9;
          this.bikeParts[3].motoComponents[this.index01].velocityXF16 -= var8;
          this.bikeParts[3].motoComponents[this.index01].velocityYF16 -= var9;
          this.bikeParts[5].motoComponents[this.index01].velocityXF16 += var10;
          this.bikeParts[5].motoComponents[this.index01].velocityYF16 += var11;
        }
        return;
      }
      if (this.riderPoseBlendF16 < 26214) {
        this.riderPoseBlendF16 += 3276;
        return;
      }
      if (this.riderPoseBlendF16 > 39321) {
        this.riderPoseBlendF16 -= 3276;
        return;
      }
      this.riderPoseBlendF16 = 32768;
    }
  }
  updatePhysics() {
    this.isInputAcceleration = this.isInputUp;
    this.isInputBreak = this.isInputDown;
    this.isInputBack = this.isInputLeft;
    this.isInputForward = this.isInputRight;
    if (this.isGenerateInputAI) {
      this.setInputFromAI();
    }
    GameCanvas.advanceFlagAnimation();
    this.updateBikeControl();
    const var1 = this.solvePhysicsStep(_GamePhysics.physicsStepCount);
    if (var1 !== 5 && !this.isRiderDown) {
      if (this.isCrashed) {
        return 3;
      }
      if (this.isTrackStarted()) {
        this.isTrackFinished = false;
        return 4;
      }
      return var1;
    }
    return 5;
  }
  isTrackStarted() {
    return this.bikeParts[1].motoComponents[this.index01].xF16 < this.levelLoader.getStartX();
  }
  hasPassedFinishLine() {
    return this.bikeParts[1].motoComponents[this.index10].xF16 > this.levelLoader.getFinishX() || this.bikeParts[2].motoComponents[this.index10].xF16 > this.levelLoader.getFinishX();
  }
  solvePhysicsStep(var1) {
    const var2 = this.finishTriggerLatched;
    let var3 = 0;
    let var4 = var1;
    while (true) {
      while (var3 < var1) {
        this.stepSimulation(var4 - var3);
        const var52 = !var2 && this.hasPassedFinishLine() ? 3 : this.detectCollisionForStep(this.index10);
        if (!var2 && this.finishTriggerLatched) {
          return var52 !== 3 ? 2 : 1;
        }
        if (var52 === 0) {
          var4 = var3 + var4 >> 1;
          continue;
        }
        if (var52 === 3) {
          this.finishTriggerLatched = true;
          var4 = var3 + var4 >> 1;
        } else {
          if (var52 === 1) {
            let var6 = 0;
            do {
              this.resolveCollision(this.index10);
              var6 = this.detectCollisionForStep(this.index10);
              if (var6 === 0) {
                return 5;
              }
            } while (var6 !== 2);
          }
          var3 = var4;
          var4 = var1;
          this.index01 = this.index01 === 1 ? 0 : 1;
          this.index10 = this.index10 === 1 ? 0 : 1;
        }
      }
      const var5 = multiplyF16(
        this.bikeParts[1].motoComponents[this.index01].xF16 - this.bikeParts[2].motoComponents[this.index01].xF16,
        this.bikeParts[1].motoComponents[this.index01].xF16 - this.bikeParts[2].motoComponents[this.index01].xF16
      ) + multiplyF16(
        this.bikeParts[1].motoComponents[this.index01].yF16 - this.bikeParts[2].motoComponents[this.index01].yF16,
        this.bikeParts[1].motoComponents[this.index01].yF16 - this.bikeParts[2].motoComponents[this.index01].yF16
      );
      if (var5 < 983040) {
        this.isCrashed = true;
      }
      if (var5 > 4587520) {
        this.isCrashed = true;
      }
      return 0;
    }
  }
  accumulateForces(var1) {
    for (let var42 = 0; var42 < 6; ++var42) {
      const var2 = this.bikeParts[var42];
      const var32 = var2.motoComponents[var1];
      var32.forceXF16 = 0;
      var32.forceYF16 = 0;
      var32.torqueF16 = 0;
      var32.forceYF16 -= divideF16(_GamePhysics.gravityForceF16, var2.inverseMassF16);
    }
    if (!this.isCrashed) {
      this.solveConstraint(this.bikeParts[0], this.constraints[1], this.bikeParts[2], var1, 65536);
      this.solveConstraint(this.bikeParts[0], this.constraints[0], this.bikeParts[1], var1, 65536);
      this.solveConstraint(this.bikeParts[2], this.constraints[6], this.bikeParts[4], var1, 131072);
      this.solveConstraint(this.bikeParts[1], this.constraints[5], this.bikeParts[3], var1, 131072);
    }
    this.solveConstraint(this.bikeParts[0], this.constraints[2], this.bikeParts[3], var1, 65536);
    this.solveConstraint(this.bikeParts[0], this.constraints[3], this.bikeParts[4], var1, 65536);
    this.solveConstraint(this.bikeParts[3], this.constraints[4], this.bikeParts[4], var1, 65536);
    this.solveConstraint(this.bikeParts[5], this.constraints[8], this.bikeParts[3], var1, 65536);
    this.solveConstraint(this.bikeParts[5], this.constraints[7], this.bikeParts[4], var1, 65536);
    this.solveConstraint(this.bikeParts[5], this.constraints[9], this.bikeParts[0], var1, 65536);
    const var3 = this.bikeParts[2].motoComponents[var1];
    this.wheelTorqueF16 = multiplyF16(this.wheelTorqueF16, 65536 - _GamePhysics.torqueDampingF16);
    var3.torqueF16 = this.wheelTorqueF16;
    if (var3.angularVelocityF16 > _GamePhysics.motoParam3) {
      var3.angularVelocityF16 = _GamePhysics.motoParam3;
    }
    if (var3.angularVelocityF16 < -_GamePhysics.motoParam3) {
      var3.angularVelocityF16 = -_GamePhysics.motoParam3;
    }
    let var4 = 0;
    let var5 = 0;
    for (let var6 = 0; var6 < 6; ++var6) {
      var4 += this.bikeParts[var6].motoComponents[var1].velocityXF16;
      var5 += this.bikeParts[var6].motoComponents[var1].velocityYF16;
    }
    var4 = divideF16(var4, 393216);
    var5 = divideF16(var5, 393216);
    let var10 = 0;
    for (let var112 = 0; var112 < 6; ++var112) {
      const var6 = this.bikeParts[var112].motoComponents[var1].velocityXF16 - var4;
      const var7 = this.bikeParts[var112].motoComponents[var1].velocityYF16 - var5;
      if ((var10 = _GamePhysics.getSmthLikeMaxAbs(var6, var7)) > 1966080) {
        const var8 = divideF16(var6, var10);
        const var9 = divideF16(var7, var10);
        this.bikeParts[var112].motoComponents[var1].velocityXF16 -= var8;
        this.bikeParts[var112].motoComponents[var1].velocityYF16 -= var9;
      }
    }
    const var11 = this.bikeParts[2].motoComponents[var1].yF16 - this.bikeParts[0].motoComponents[var1].yF16 >= 0 ? 1 : -1;
    const var12 = this.bikeParts[2].motoComponents[var1].velocityXF16 - this.bikeParts[0].motoComponents[var1].velocityXF16 >= 0 ? 1 : -1;
    this.rotationSpeedF16 = var11 * var12 > 0 ? var10 : -var10;
  }
  static getSmthLikeMaxAbs(xF16, yF16) {
    const absXF16 = abs(xF16);
    const absYF16 = abs(yF16);
    let maxAbs;
    let minAbs;
    if (absYF16 >= absXF16) {
      maxAbs = absYF16;
      minAbs = absXF16;
    } else {
      maxAbs = absXF16;
      minAbs = absYF16;
    }
    return multiplyF16(64448, maxAbs) + multiplyF16(28224, minAbs);
  }
  solveConstraint(var1, var2, var3, var4, var5) {
    const var6 = var1.motoComponents[var4];
    const var7 = var3.motoComponents[var4];
    let var8 = var6.xF16 - var7.xF16;
    let var9 = var6.yF16 - var7.yF16;
    const var10 = _GamePhysics.getSmthLikeMaxAbs(var8, var9);
    if (abs(var10) >= 3) {
      var8 = divideF16(var8, var10);
      var9 = divideF16(var9, var10);
      const var11 = var10 - var2.yF16;
      let var12 = multiplyF16(var8, multiplyF16(var11, var2.xF16));
      let var13 = multiplyF16(var9, multiplyF16(var11, var2.xF16));
      const var14 = var6.velocityXF16 - var7.velocityXF16;
      const var15 = var6.velocityYF16 - var7.velocityYF16;
      const var16 = multiplyF16(multiplyF16(var8, var14) + multiplyF16(var9, var15), var2.angleF16);
      var12 += multiplyF16(var8, var16);
      var13 += multiplyF16(var9, var16);
      var12 = multiplyF16(var12, var5);
      var13 = multiplyF16(var13, var5);
      var6.forceXF16 -= var12;
      var6.forceYF16 -= var13;
      var7.forceXF16 += var12;
      var7.forceYF16 += var13;
    }
  }
  integrateVelocities(var1, var2, var3) {
    for (let var7 = 0; var7 < 6; ++var7) {
      const var4 = this.bikeParts[var7].motoComponents[var1];
      const var5 = this.bikeParts[var7].motoComponents[var2];
      var5.xF16 = multiplyF16(var4.velocityXF16, var3);
      var5.yF16 = multiplyF16(var4.velocityYF16, var3);
      const var6 = multiplyF16(var3, this.bikeParts[var7].inverseMassF16);
      var5.velocityXF16 = multiplyF16(var4.forceXF16, var6);
      var5.velocityYF16 = multiplyF16(var4.forceYF16, var6);
    }
  }
  blendState(var1, var2, var3) {
    for (let var7 = 0; var7 < 6; ++var7) {
      const var4 = this.bikeParts[var7].motoComponents[var1];
      const var5 = this.bikeParts[var7].motoComponents[var2];
      const var6 = this.bikeParts[var7].motoComponents[var3];
      var4.xF16 = var5.xF16 + (var6.xF16 >> 1);
      var4.yF16 = var5.yF16 + (var6.yF16 >> 1);
      var4.velocityXF16 = var5.velocityXF16 + (var6.velocityXF16 >> 1);
      var4.velocityYF16 = var5.velocityYF16 + (var6.velocityYF16 >> 1);
    }
  }
  stepSimulation(var1) {
    this.accumulateForces(this.index01);
    this.integrateVelocities(this.index01, 2, var1);
    this.blendState(4, this.index01, 2);
    this.accumulateForces(4);
    this.integrateVelocities(4, 3, var1 >> 1);
    this.blendState(4, this.index01, 3);
    this.blendState(this.index10, this.index01, 2);
    this.blendState(this.index10, this.index10, 3);
    for (let var4 = 1; var4 <= 2; ++var4) {
      const var2 = this.bikeParts[var4].motoComponents[this.index01];
      const var3 = this.bikeParts[var4].motoComponents[this.index10];
      var3.angleF16 = var2.angleF16 + multiplyF16(var1, var2.angularVelocityF16);
      var3.angularVelocityF16 = var2.angularVelocityF16 + multiplyF16(var1, multiplyF16(this.bikeParts[var4].angularForceFactorF16, var2.torqueF16));
    }
  }
  detectCollisionForStep(var1) {
    let var2 = 2;
    const var4 = max3(this.bikeParts[1].motoComponents[var1].xF16, this.bikeParts[2].motoComponents[var1].xF16, this.bikeParts[5].motoComponents[var1].xF16);
    const var5 = min3(this.bikeParts[1].motoComponents[var1].xF16, this.bikeParts[2].motoComponents[var1].xF16, this.bikeParts[5].motoComponents[var1].xF16);
    this.levelLoader.updateVisiblePointRange(var5 - _GamePhysics.const175_1_half[0], var4 + _GamePhysics.const175_1_half[0], this.bikeParts[5].motoComponents[var1].yF16);
    let var6 = this.bikeParts[1].motoComponents[var1].xF16 - this.bikeParts[2].motoComponents[var1].xF16;
    const var7 = this.bikeParts[1].motoComponents[var1].yF16 - this.bikeParts[2].motoComponents[var1].yF16;
    const var8 = _GamePhysics.getSmthLikeMaxAbs(var6, var7);
    var6 = divideF16(var6, var8);
    const var9 = -divideF16(var7, var8);
    const var10 = var6;
    for (let var11 = 0; var11 < 6; ++var11) {
      if (var11 !== 4 && var11 !== 3) {
        const var3 = this.bikeParts[var11].motoComponents[var1];
        if (var11 === 0) {
          var3.xF16 += var9;
          var3.yF16 += var10;
        }
        const var12 = this.levelLoader.detectCollision(var3, this.bikeParts[var11].collisionShapeIndex);
        if (var11 === 0) {
          var3.xF16 -= var9;
          var3.yF16 -= var10;
        }
        this.collisionNormalXF16 = this.levelLoader.collisionNormalXF16;
        this.collisionNormalYF16 = this.levelLoader.collisionNormalYF16;
        if (var11 === 5 && var12 !== 2) {
          this.isRiderDown = true;
        }
        if (var11 === 1 && var12 !== 2) {
          this.isTrackFinished = true;
        }
        if (var12 === 1) {
          this.collisionBodyIndex = var11;
          var2 = 1;
        } else if (var12 === 0) {
          this.collisionBodyIndex = var11;
          var2 = 0;
          break;
        }
      }
    }
    return var2;
  }
  resolveCollision(var1) {
    const var2 = this.bikeParts[this.collisionBodyIndex];
    const var3 = var2.motoComponents[var1];
    var3.xF16 += multiplyF16(this.collisionNormalXF16, 3276);
    var3.yF16 += multiplyF16(this.collisionNormalYF16, 3276);
    let var4;
    let var5;
    let var6;
    let var7;
    let var8;
    if (this.isInputBreak && (this.collisionBodyIndex === 2 || this.collisionBodyIndex === 1) && var3.angularVelocityF16 < 6553) {
      var4 = _GamePhysics.tireGripF16 - _GamePhysics.motoParam7;
      var5 = 13107;
      var6 = 39321;
      var7 = 26214 - _GamePhysics.motoParam7;
      var8 = 26214 - _GamePhysics.motoParam7;
    } else {
      var4 = _GamePhysics.tireGripF16;
      var5 = _GamePhysics.tireDampingF16;
      var6 = _GamePhysics.tireAngularDampingF16;
      var7 = _GamePhysics.motoParam1;
      var8 = _GamePhysics.motoParam2;
    }
    const var9 = _GamePhysics.getSmthLikeMaxAbs(this.collisionNormalXF16, this.collisionNormalYF16);
    this.collisionNormalXF16 = divideF16(this.collisionNormalXF16, var9);
    this.collisionNormalYF16 = divideF16(this.collisionNormalYF16, var9);
    const var10 = var3.velocityXF16;
    const var11 = var3.velocityYF16;
    const var12 = -(multiplyF16(var10, this.collisionNormalXF16) + multiplyF16(var11, this.collisionNormalYF16));
    const var13 = -(multiplyF16(var10, -this.collisionNormalYF16) + multiplyF16(var11, this.collisionNormalXF16));
    const var14 = multiplyF16(var4, var3.angularVelocityF16) - multiplyF16(var5, divideF16(var13, var2.collisionRadiusF16));
    const var15 = multiplyF16(var7, var13) - multiplyF16(var6, multiplyF16(var3.angularVelocityF16, var2.collisionRadiusF16));
    const var16 = -multiplyF16(var8, var12);
    const var17 = multiplyF16(-var15, -this.collisionNormalYF16);
    const var18 = multiplyF16(-var15, this.collisionNormalXF16);
    const var19 = multiplyF16(-var16, this.collisionNormalXF16);
    const var20 = multiplyF16(-var16, this.collisionNormalYF16);
    var3.angularVelocityF16 = var14;
    var3.velocityXF16 = var17 + var19;
    var3.velocityYF16 = var18 + var20;
  }
  setEnableLookAhead(value) {
    this.isEnableLookAhead = value;
  }
  setMinimalScreenWH(minWH) {
    this.lookAheadClampF16 = divideF16(multiplyF16(655360, minWH << 16), 8388608);
  }
  getCamPosX() {
    if (this.isEnableLookAhead) {
      this.camShiftX = divideF16(this.motoComponents[0].velocityXF16, 1572864) + multiplyF16(this.camShiftX, 57344);
    } else {
      this.camShiftX = 0;
    }
    this.camShiftX = this.camShiftX < this.lookAheadClampF16 ? this.camShiftX : this.lookAheadClampF16;
    this.camShiftX = this.camShiftX < -this.lookAheadClampF16 ? -this.lookAheadClampF16 : this.camShiftX;
    return this.motoComponents[0].xF16 + this.camShiftX << 2 >> 16;
  }
  getCamPosY() {
    if (this.isEnableLookAhead) {
      this.camShiftY = divideF16(this.motoComponents[0].velocityYF16, 1572864) + multiplyF16(this.camShiftY, 57344);
    } else {
      this.camShiftY = 0;
    }
    this.camShiftY = this.camShiftY < this.lookAheadClampF16 ? this.camShiftY : this.lookAheadClampF16;
    this.camShiftY = this.camShiftY < -this.lookAheadClampF16 ? -this.lookAheadClampF16 : this.camShiftY;
    return this.motoComponents[0].yF16 + this.camShiftY << 2 >> 16;
  }
  getProgressF16() {
    const var1 = this.motoComponents[1].xF16 < this.motoComponents[2].xF16 ? this.motoComponents[2].xF16 : this.motoComponents[1].xF16;
    return this.isCrashed ? this.levelLoader.getProgressF16(this.motoComponents[0].xF16) : this.levelLoader.getProgressF16(var1);
  }
  syncRenderStateFromSimulation() {
    for (let var2 = 0; var2 < 6; ++var2) {
      this.bikeParts[var2].motoComponents[5].xF16 = this.bikeParts[var2].motoComponents[this.index01].xF16;
      this.bikeParts[var2].motoComponents[5].yF16 = this.bikeParts[var2].motoComponents[this.index01].yF16;
      this.bikeParts[var2].motoComponents[5].angleF16 = this.bikeParts[var2].motoComponents[this.index01].angleF16;
    }
    this.bikeParts[0].motoComponents[5].velocityXF16 = this.bikeParts[0].motoComponents[this.index01].velocityXF16;
    this.bikeParts[0].motoComponents[5].velocityYF16 = this.bikeParts[0].motoComponents[this.index01].velocityYF16;
    this.bikeParts[2].motoComponents[5].angularVelocityF16 = this.bikeParts[2].motoComponents[this.index01].angularVelocityF16;
  }
  setMotoComponents() {
    for (let i = 0; i < 6; ++i) {
      this.motoComponents[i].xF16 = this.bikeParts[i].motoComponents[5].xF16;
      this.motoComponents[i].yF16 = this.bikeParts[i].motoComponents[5].yF16;
      this.motoComponents[i].angleF16 = this.bikeParts[i].motoComponents[5].angleF16;
    }
    this.motoComponents[0].velocityXF16 = this.bikeParts[0].motoComponents[5].velocityXF16;
    this.motoComponents[0].velocityYF16 = this.bikeParts[0].motoComponents[5].velocityYF16;
    this.motoComponents[2].angularVelocityF16 = this.bikeParts[2].motoComponents[5].angularVelocityF16;
  }
  renderEngine(gameCanvas, var2, var3) {
    const engineAngle4F16 = MathF16.atan2F16(this.motoComponents[0].xF16 - this.motoComponents[3].xF16, this.motoComponents[0].yF16 - this.motoComponents[3].yF16);
    const fenderAngle4F16 = MathF16.atan2F16(this.motoComponents[0].xF16 - this.motoComponents[4].xF16, this.motoComponents[0].yF16 - this.motoComponents[4].yF16);
    let engineXF16 = (this.motoComponents[0].xF16 >> 1) + (this.motoComponents[3].xF16 >> 1);
    let engineYF16 = (this.motoComponents[0].yF16 >> 1) + (this.motoComponents[3].yF16 >> 1);
    let fenderXF16 = (this.motoComponents[0].xF16 >> 1) + (this.motoComponents[4].xF16 >> 1);
    let fenderYF16 = (this.motoComponents[0].yF16 >> 1) + (this.motoComponents[4].yF16 >> 1);
    const var10 = -var3;
    engineXF16 += multiplyF16(var10, 65536) - multiplyF16(var2, 32768);
    engineYF16 += multiplyF16(var2, 65536) - multiplyF16(var3, 32768);
    fenderXF16 += multiplyF16(var10, 65536) - multiplyF16(var2, 117964);
    fenderYF16 += multiplyF16(var2, 65536) - multiplyF16(var3, 131072);
    gameCanvas.renderFender(fenderXF16 << 2 >> 16, fenderYF16 << 2 >> 16, fenderAngle4F16);
    gameCanvas.renderEngine(engineXF16 << 2 >> 16, engineYF16 << 2 >> 16, engineAngle4F16);
  }
  renderMotoFork(canvas) {
    canvas.setColor(128, 128, 128);
    canvas.drawLineF16(this.motoComponents[3].xF16, this.motoComponents[3].yF16, this.motoComponents[1].xF16, this.motoComponents[1].yF16);
  }
  renderWheelTires(canvas) {
    let backWheelIsThin = 1;
    let forwardWheelIsThin = 1;
    switch (_GamePhysics.curentMotoLeague) {
      case 1:
        backWheelIsThin = 0;
        break;
      case 2:
      case 3:
        forwardWheelIsThin = 0;
        backWheelIsThin = 0;
    }
    canvas.drawWheelTires(this.motoComponents[2].xF16 << 2 >> 16, this.motoComponents[2].yF16 << 2 >> 16, backWheelIsThin);
    canvas.drawWheelTires(this.motoComponents[1].xF16 << 2 >> 16, this.motoComponents[1].yF16 << 2 >> 16, forwardWheelIsThin);
  }
  renderWheelSpokes(gameCanvas) {
    const var2 = this.bikeParts[1].collisionRadiusF16;
    const xxxF16 = multiplyF16(var2, 58982);
    const yyyF16 = multiplyF16(var2, 45875);
    gameCanvas.setColor(0, 0, 0);
    if (Micro.isInGameMenu) {
      gameCanvas.drawCircle(this.motoComponents[1].xF16 << 2 >> 16, this.motoComponents[1].yF16 << 2 >> 16, var2 + var2 << 2 >> 16);
      gameCanvas.drawCircle(this.motoComponents[1].xF16 << 2 >> 16, this.motoComponents[1].yF16 << 2 >> 16, xxxF16 + xxxF16 << 2 >> 16);
      gameCanvas.drawCircle(this.motoComponents[2].xF16 << 2 >> 16, this.motoComponents[2].yF16 << 2 >> 16, var2 + var2 << 2 >> 16);
      gameCanvas.drawCircle(this.motoComponents[2].xF16 << 2 >> 16, this.motoComponents[2].yF16 << 2 >> 16, yyyF16 + yyyF16 << 2 >> 16);
    }
    let var6 = 0;
    let angle = this.motoComponents[1].angleF16;
    let cosF16 = MathF16.cosF16(angle);
    let sinF16 = MathF16.sinF16(angle);
    let dxF16 = multiplyF16(cosF16, xxxF16) + multiplyF16(-sinF16, var6);
    let dyF16 = multiplyF16(sinF16, xxxF16) + multiplyF16(cosF16, var6);
    angle = 82354;
    cosF16 = MathF16.cosF16(82354);
    sinF16 = MathF16.sinF16(angle);
    for (let i = 0; i < 5; ++i) {
      gameCanvas.drawLineF16(this.motoComponents[1].xF16, this.motoComponents[1].yF16, this.motoComponents[1].xF16 + dxF16, this.motoComponents[1].yF16 + dyF16);
      const var10 = dxF16;
      dxF16 = multiplyF16(cosF16, dxF16) + multiplyF16(-sinF16, dyF16);
      dyF16 = multiplyF16(sinF16, var10) + multiplyF16(cosF16, dyF16);
    }
    var6 = 0;
    angle = this.motoComponents[2].angleF16;
    cosF16 = MathF16.cosF16(angle);
    sinF16 = MathF16.sinF16(angle);
    dxF16 = multiplyF16(cosF16, xxxF16) + multiplyF16(-sinF16, var6);
    dyF16 = multiplyF16(sinF16, xxxF16) + multiplyF16(cosF16, var6);
    angle = 82354;
    cosF16 = MathF16.cosF16(82354);
    sinF16 = MathF16.sinF16(angle);
    for (let i = 0; i < 5; ++i) {
      gameCanvas.drawLineF16(this.motoComponents[2].xF16, this.motoComponents[2].yF16, this.motoComponents[2].xF16 + dxF16, this.motoComponents[2].yF16 + dyF16);
      const var10 = dxF16;
      dxF16 = multiplyF16(cosF16, dxF16) + multiplyF16(-sinF16, dyF16);
      dyF16 = multiplyF16(sinF16, var10) + multiplyF16(cosF16, dyF16);
    }
    if (_GamePhysics.curentMotoLeague > 0) {
      gameCanvas.setColor(255, 0, 0);
      if (_GamePhysics.curentMotoLeague > 2) {
        gameCanvas.setColor(100, 100, 255);
      }
      gameCanvas.drawCircle(this.motoComponents[2].xF16 << 2 >> 16, this.motoComponents[2].yF16 << 2 >> 16, 4);
      gameCanvas.drawCircle(this.motoComponents[1].xF16 << 2 >> 16, this.motoComponents[1].yF16 << 2 >> 16, 4);
    }
  }
  renderSmth(gameCanvas, var2, var3, var4, var5) {
    let var6 = 0;
    let var7 = 65536;
    const var8 = this.motoComponents[0].xF16;
    const var9 = this.motoComponents[0].yF16;
    let x6F16 = 0;
    let y6F16 = 0;
    let xF16 = 0;
    let yF16 = 0;
    let var14 = 0;
    let var15 = 0;
    let x2F16 = 0;
    let y2F16 = 0;
    let x3F16 = 0;
    let y3F16 = 0;
    let x4F16 = 0;
    let y4F16 = 0;
    let circleXF16 = 0;
    let circleYF16 = 0;
    let x5F16 = 0;
    let y5F16 = 0;
    let var27 = [];
    let var28 = [];
    let var29 = [];
    if (this.isRenderDriverWithSprites) {
      if (this.riderPoseBlendF16 < 32768) {
        var28 = this.hardcodedArr2;
        var29 = this.hardcodedArr1;
        var7 = multiplyF16(this.riderPoseBlendF16, 131072);
      } else if (this.riderPoseBlendF16 > 32768) {
        var6 = 1;
        var28 = this.hardcodedArr1;
        var29 = this.hardcodedArr3;
        var7 = multiplyF16(this.riderPoseBlendF16 - 32768, 131072);
      } else {
        var27 = this.hardcodedArr1;
      }
    } else if (this.riderPoseBlendF16 < 32768) {
      var28 = this.hardcodedArr5;
      var29 = this.hardcodedArr4;
      var7 = multiplyF16(this.riderPoseBlendF16, 131072);
    } else if (this.riderPoseBlendF16 > 32768) {
      var6 = 1;
      var28 = this.hardcodedArr4;
      var29 = this.hardcodedArr6;
      var7 = multiplyF16(this.riderPoseBlendF16 - 32768, 131072);
    } else {
      var27 = this.hardcodedArr4;
    }
    for (let var30 = 0; var30 < this.hardcodedArr1.length; ++var30) {
      let var31;
      let var32;
      if (var28.length !== 0) {
        var32 = multiplyF16(var28[var30][0], 65536 - var7) + multiplyF16(var29[var30][0], var7);
        var31 = multiplyF16(var28[var30][1], 65536 - var7) + multiplyF16(var29[var30][1], var7);
      } else {
        var32 = var27[var30][0];
        var31 = var27[var30][1];
      }
      const xxF16 = var8 + multiplyF16(var4, var32) + multiplyF16(var2, var31);
      const yyF16 = var9 + multiplyF16(var5, var32) + multiplyF16(var3, var31);
      switch (var30) {
        case 0:
          x2F16 = xxF16;
          y2F16 = yyF16;
          break;
        case 1:
          x3F16 = xxF16;
          y3F16 = yyF16;
          break;
        case 2:
          x4F16 = xxF16;
          y4F16 = yyF16;
          break;
        case 3:
          circleXF16 = xxF16;
          circleYF16 = yyF16;
          break;
        case 4:
          x5F16 = xxF16;
          y5F16 = yyF16;
          break;
        case 5:
          xF16 = xxF16;
          yF16 = yyF16;
          break;
        case 6:
          var14 = xxF16;
          var15 = yyF16;
          break;
        case 7:
          x6F16 = xxF16;
          y6F16 = yyF16;
      }
    }
    const var26 = multiplyF16(this.riderPoseBlendTable[var6][0], 65536 - var7) + multiplyF16(this.riderPoseBlendTable[var6 + 1][0], var7);
    if (this.isRenderDriverWithSprites) {
      gameCanvas.renderBodyPart(xF16 << 2, yF16 << 2, x2F16 << 2, y2F16 << 2, 1);
      gameCanvas.renderBodyPart(x2F16 << 2, y2F16 << 2, x3F16 << 2, y3F16 << 2, 1);
      gameCanvas.renderBodyPart(x3F16 << 2, y3F16 << 2, x4F16 << 2, y4F16 << 2, 2, var26);
      gameCanvas.renderBodyPart(x4F16 << 2, y4F16 << 2, x5F16 << 2, y5F16 << 2, 0);
      let var30 = MathF16.atan2F16(var2, var3);
      if (this.riderPoseBlendF16 > 32768) {
        var30 += 20588;
      }
      gameCanvas.drawHelmet(circleXF16 << 2 >> 16, circleYF16 << 2 >> 16, var30);
    } else {
      gameCanvas.setColor(0, 0, 0);
      gameCanvas.drawLineF16(xF16, yF16, x2F16, y2F16);
      gameCanvas.drawLineF16(x2F16, y2F16, x3F16, y3F16);
      gameCanvas.setColor(0, 0, 128);
      gameCanvas.drawLineF16(x3F16, y3F16, x4F16, y4F16);
      gameCanvas.drawLineF16(x4F16, y4F16, x5F16, y5F16);
      gameCanvas.drawLineF16(x5F16, y5F16, x6F16, y6F16);
      const var30 = 65536;
      gameCanvas.setColor(156, 0, 0);
      gameCanvas.drawCircle(circleXF16 << 2 >> 16, circleYF16 << 2 >> 16, var30 + var30 << 2 >> 16);
    }
    gameCanvas.setColor(0, 0, 0);
    gameCanvas.drawForthSpriteByCenter(x6F16 << 2 >> 16, y6F16 << 2 >> 16);
    gameCanvas.drawForthSpriteByCenter(var14 << 2 >> 16, var15 << 2 >> 16);
  }
  renderMotoAsLines(gameCanvas, var2, var3, var4, var5) {
    const var7 = this.motoComponents[2].xF16;
    const var8 = this.motoComponents[2].yF16;
    const var9 = var7 + multiplyF16(var4, 32768);
    const var10 = var8 + multiplyF16(var5, 32768);
    const var11 = var7 - multiplyF16(var4, 32768);
    const var12 = var8 - multiplyF16(var5, 32768);
    const var13 = this.motoComponents[0].xF16 + multiplyF16(var2, 32768);
    const var14 = this.motoComponents[0].yF16 + multiplyF16(var3, 32768);
    const var15 = var13 - multiplyF16(var2, 131072);
    const var16 = var14 - multiplyF16(var3, 131072);
    const var17 = var15 + multiplyF16(var4, 65536);
    const var18 = var16 + multiplyF16(var5, 65536);
    const var19 = var15 + multiplyF16(var2, 49152) + multiplyF16(var4, 49152);
    const var20 = var16 + multiplyF16(var3, 49152) + multiplyF16(var5, 49152);
    const var21 = var15 + multiplyF16(var4, 32768);
    const var22 = var16 + multiplyF16(var5, 32768);
    const var23 = this.motoComponents[1].xF16;
    const var24 = this.motoComponents[1].yF16;
    const var25 = this.motoComponents[4].xF16 - multiplyF16(var2, 49152);
    const var26 = this.motoComponents[4].yF16 - multiplyF16(var3, 49152);
    const var27 = var25 - multiplyF16(var4, 32768);
    const var28 = var26 - multiplyF16(var5, 32768);
    const var29 = var25 - multiplyF16(var2, 131072) + multiplyF16(var4, 16384);
    const var30 = var26 - multiplyF16(var3, 131072) + multiplyF16(var5, 16384);
    const var31 = this.motoComponents[3].xF16;
    const var32 = this.motoComponents[3].yF16;
    const var33 = var31 + multiplyF16(var4, 32768);
    const var34 = var32 + multiplyF16(var5, 32768);
    const var35 = var31 + multiplyF16(var4, 114688) - multiplyF16(var2, 32768);
    const var36 = var32 + multiplyF16(var5, 114688) - multiplyF16(var3, 32768);
    gameCanvas.setColor(50, 50, 50);
    gameCanvas.drawCircle(var21 << 2 >> 16, var22 << 2 >> 16, 32768 + 32768 << 2 >> 16);
    if (!this.isCrashed) {
      gameCanvas.drawLineF16(var9, var10, var17, var18);
      gameCanvas.drawLineF16(var11, var12, var15, var16);
    }
    gameCanvas.drawLineF16(var13, var14, var15, var16);
    gameCanvas.drawLineF16(var13, var14, var31, var32);
    gameCanvas.drawLineF16(var19, var20, var33, var34);
    gameCanvas.drawLineF16(var33, var34, var35, var36);
    if (!this.isCrashed) {
      gameCanvas.drawLineF16(var31, var32, var23, var24);
      gameCanvas.drawLineF16(var35, var36, var23, var24);
    }
    gameCanvas.drawLineF16(var17, var18, var27, var28);
    gameCanvas.drawLineF16(var19, var20, var25, var26);
    gameCanvas.drawLineF16(var25, var26, var29, var30);
    gameCanvas.drawLineF16(var27, var28, var29, var30);
  }
  renderGame(gameCanvas) {
    gameCanvas.clearScreenWithWhite();
    let xxF16 = this.motoComponents[3].xF16 - this.motoComponents[4].xF16;
    let yyF16 = this.motoComponents[3].yF16 - this.motoComponents[4].yF16;
    const maxAbs = _GamePhysics.getSmthLikeMaxAbs(xxF16, yyF16);
    if (maxAbs !== 0) {
      xxF16 = divideF16(xxF16, maxAbs);
      yyF16 = divideF16(yyF16, maxAbs);
    }
    const var5 = -yyF16;
    if (this.isCrashed) {
      let var8 = this.motoComponents[4].xF16;
      let var7 = this.motoComponents[3].xF16;
      if (var7 >= var8) {
        const var9 = var7;
        var7 = var8;
        var8 = var9;
      }
      this.levelLoader.gameLevel?.setShadowProjectionRange(var7, var8);
    }
    if (LevelLoader.isEnabledPerspective) {
      this.levelLoader.renderLevel3D(gameCanvas, this.motoComponents[0].xF16, this.motoComponents[0].yF16);
    }
    if (this.isRenderMotoWithSprites) {
      this.renderEngine(gameCanvas, xxF16, yyF16);
    }
    if (!Micro.isInGameMenu) {
      this.renderWheelTires(gameCanvas);
    }
    this.renderWheelSpokes(gameCanvas);
    if (this.isRenderMotoWithSprites) {
      gameCanvas.setColor(170, 0, 0);
    } else {
      gameCanvas.setColor(50, 50, 50);
    }
    gameCanvas.drawWheelArc(this.motoComponents[1].xF16 << 2 >> 16, this.motoComponents[1].yF16 << 2 >> 16, _GamePhysics.const175_1_half[0] << 2 >> 16, MathF16.atan2F16(xxF16, yyF16));
    if (!this.isCrashed) {
      this.renderMotoFork(gameCanvas);
    }
    this.renderSmth(gameCanvas, xxF16, yyF16, var5, xxF16);
    if (!this.isRenderMotoWithSprites) {
      this.renderMotoAsLines(gameCanvas, xxF16, yyF16, var5, xxF16);
    }
    this.levelLoader.renderTrackNearestLine(gameCanvas);
  }
};
export {
  FileStream,
  GameLevel,
  GamePhysics,
  LevelLoader
};
