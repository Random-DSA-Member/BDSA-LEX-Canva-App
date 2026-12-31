import React, { useState } from "react";
import { findFonts } from "@canva/asset";
import { useFeatureSupport } from "@canva/app-hooks";
import { Button, Rows, Text, TextInput } from "@canva/app-ui-kit";
import { addElementAtCursor, addElementAtPoint } from "@canva/design";
import { requestOpenExternalUrl } from "@canva/platform";
import { FormattedMessage, useIntl } from "react-intl";
import * as styles from "styles/components.css";
import { openDesign } from "@canva/design";

export const DOCS_URL = "https://www.canva.dev/docs/apps/";

export const App = () => {
  const [qnumber, setQnumber] = useState("");
  const [english, setEnglish] = useState("");
  const [spanish, setSpanish] = useState("");
  const [gender, setGender] = useState("");
  
  const getFontRef = async () => {
    const { fonts } = await findFonts();
    for (let font of fonts) {
      if (font.name == "Lato") {
        return font.ref;
      }
    }
  };

  let questionNumberFill = {"type":"solid","color":"#a2a2a2"};
  let questionFill = {"type":"solid","color":"#646464"};
  let questionStroke = {"type":"solid","color":"#666666"};
  let sentenceStarterFill = {"type":"solid","color":"#daecff"};
  let responseStroke = {"type":"solid","color":"#005dbf"};
  
  let questionFormatting = {
    fontSize: 15.4667,
    textAlign: "start",
    color: "#ffffff",
    fontStyle: "normal",
    lineHeightEm: 1.2
  };
  let questionNumberFormatting = {
    fontSize: 26.665,
    textAlign: "start",
    color: "#ffffff",
    fontStyle: "normal",
    lineHeightEm: 1.4
  };
  let sentenceStarterFormatting = {
    fontSize: 15.4667,
    textAlign: "start",
    color: "#005dbf",
    fontStyle: "normal",
    lineHeightEm: 1.2
  };
  let responseWordFormatting = {
    fontSize: 15.5294,
    textAlign: "start",
    color: "#005dbf",
    fontStyle: "normal",
    lineHeightEm: 1.2
  };

  let fontWeights = ["heavy", "normal", "light"];
  let PIXELS_PER_INCH = 96;
  let PIXELS_PER_LINE = PIXELS_PER_INCH/8;

  const RADIUS_PIXELS = 11;
  const arcTo = (dstx, dsty) => {
    return `A ${RADIUS_PIXELS} ${RADIUS_PIXELS} 0 0 1 ${dstx} ${dsty}`;
  };

  const getPath = (width, height) => {
    let commands = [];
    commands.push(`M ${RADIUS_PIXELS} 0`);
    commands.push(`L ${width-RADIUS_PIXELS} 0`);
    commands.push(arcTo(width, RADIUS_PIXELS));
    commands.push(`L ${width} ${height-RADIUS_PIXELS}`);
    commands.push(arcTo(width-RADIUS_PIXELS, height));
    commands.push(`L ${RADIUS_PIXELS} ${height}`);
    commands.push(arcTo(0, height-RADIUS_PIXELS));
    commands.push(`L 0 ${RADIUS_PIXELS}`);
    commands.push(arcTo(RADIUS_PIXELS, 0));
    commands.push("Z");
    return commands.join(" ");
  };

  const addBoxAroundText = async (fillContainer, strokeContainer, strokeWeight) => {
    await openDesign({ type: "current_page" }, async (session) => {
      let lowestTextTop = 0;
      let rightestPoint = 0;
      let leftestPoint = 0;
      let chosenElement = undefined;
      session.page.elements.forEach((element) => {
        if (element.type === "text") {
          lowestTextTop = Math.max(lowestTextTop, element.top);
        }
      });
      session.page.elements.forEach((element) => {
        if (element.top+element.height > lowestTextTop) {
          let curRight = element.left+element.width;
          if (curRight > rightestPoint) {
            chosenElement = element;
            rightestPoint = curRight;
            leftestPoint = element.left;
          }
        }
      });

      let curX = leftestPoint - PIXELS_PER_LINE;
      let curY = lowestTextTop - PIXELS_PER_LINE;
      let maxX = rightestPoint + PIXELS_PER_LINE;
      maxX = Math.ceil(maxX/PIXELS_PER_LINE)*PIXELS_PER_LINE;
      let curWidth = maxX-curX;
      let curHeight = 5 * PIXELS_PER_LINE;
      await addBox(session, chosenElement, curX, curY, curWidth, curHeight, fillContainer, strokeContainer, strokeWeight);
    });
  };

  const addBox = async (session, chosenElement, curX, curY, curWidth, curHeight, fillContainer, strokeContainer, strokeWeight) => {
    let path = {
      d: getPath(curWidth, curHeight),
      stroke: { weight: strokeWeight }
    };
    if (fillContainer !== undefined) {
      path.fill = {colorContainer: fillContainer};
    }
    if (strokeContainer !== undefined) {
      path.stroke.colorContainer = strokeContainer;
    }

    console.log(curX, curY, curWidth, curHeight, JSON.stringify(path));
    const shapeElement = session.helpers.elementStateBuilder.createShapeElement({
      left: curX,
      top: curY,
      width: curWidth,
      height: curHeight,
      viewBox: {
        left: 0,
        top: 0,
        width: curWidth,
        height: curHeight
      },
      paths: [path]
    });
    session.page.elements.insertBefore(chosenElement, shapeElement);
    await session.sync();
  };

  const getSession = async (reuseSession, hook) => {
    if (reuseSession !== undefined) {
      await hook(reuseSession);
      return;
    }
    await openDesign({ type: "current_page" }, hook);
  };
  
  const addTextElem = async (formatting, xInch, maxWidth, hook, reuseSession, forceWord, forceX, forceY, forceWidth) => {
    let fontRef = await getFontRef();
    formatting.fontRef = fontRef;

    let word = forceWord;
    if (forceWord === undefined) {
      word = [english, spanish, gender];
    }
    
    await getSession(reuseSession, async (session) => {
      let lowestTextTop = 0;
      let rightestPoint = 0;
      session.page.elements.forEach((element) => {
        if (element.type === "text") {
          lowestTextTop = Math.max(lowestTextTop, element.top);
        }
        if (element.type === "rect") {
          if (element.fill.mediaContainer) {
            console.log(JSON.stringify(element.fill.mediaContainer.ref));
          }
        }
      });
      session.page.elements.forEach((element) => {
        if (element.top+element.height > lowestTextTop) {
          rightestPoint = Math.max(rightestPoint, element.left+element.width);
        }
      });

      let curX = undefined;
      let curY = undefined;
      if (forceX !== undefined) {
        curX = forceX;
        curY = forceY;
      } else if (xInch !== undefined) {
        curX = xInch * PIXELS_PER_INCH;
        curY = lowestTextTop + 6 * PIXELS_PER_LINE;
        if (lowestTextTop === 0) {
          curY = 5 * PIXELS_PER_LINE;
        }
      } else {
        curX = rightestPoint + 2 * PIXELS_PER_LINE;
        curY = lowestTextTop;
      }
      
      let regions = [];
      for (let i = 0; i < word.length; i++) {
        formatting.fontWeight = fontWeights[i];
        let curWord = word[i];
        if (word[i].length == 0) {
          if (i == 0) throw new Error("Empty English text");
          continue;
        }
        if (i == 0) curWord = curWord+"\n";
        if (i == 1) curWord = curWord+" ";
        regions.push({ text: curWord, formatting: { ...formatting } });
      }
      const textElement = session.helpers.elementStateBuilder.createTextElement({
        left: curX,
        top: curY,
        width: (forceWidth === undefined) ? maxWidth*PIXELS_PER_INCH : forceWidth,
        rotation: 0,
        transparency: 0,
        text: {
          regions: regions
        }
      });
      session.page.elements.insertBefore(undefined, textElement);
      await session.sync();
      if (hook !== undefined) {
        await hook(session, curY);
      }
    });
  };

  const addQuestion = async () => {
    addTextElem(questionFormatting, 1.375, 6, async (session, curY) => {
      await addBox(session, undefined, 4*PIXELS_PER_LINE, curY-PIXELS_PER_LINE, 4*PIXELS_PER_LINE, 5*PIXELS_PER_LINE, questionNumberFill, questionStroke, 0);
      if (qnumber.length > 0) {
        await addTextElem(questionNumberFormatting, undefined, undefined, undefined, session, [qnumber], 0.67*PIXELS_PER_INCH, curY, 0.16*PIXELS_PER_INCH);
      }
    });
  };

  const positionArrowRect = async () => {
    await openDesign({ type: "current_page" }, async (session) => {
      let lowestRectTop = 0;
      let lowestNonRectPoint = 0;
      let rightestOfLowest = 0;
      let chosenElement = undefined;
      session.page.elements.forEach((element) => {
        if (element.type === "rect") {
          if (element.top > lowestRectTop) {
            lowestRectTop = element.top;
            chosenElement = element;
          }
          return;
        }

        if (element.type === "shape") {
          let curLowest = element.top+element.height;
          if (curLowest > lowestNonRectPoint) {
            lowestNonRectPoint = curLowest;
            rightestOfLowest = element.left;
          } else if (curLowest == lowestNonRectPoint) {
            rightestOfLowest = Math.max(rightestOfLowest, element.left);
          }
        }
      });
      chosenElement.top = lowestNonRectPoint + PIXELS_PER_LINE;
      chosenElement.left = rightestOfLowest;
      await session.sync();
    });
  };

  const intl = useIntl();

  return (
    <div className={styles.scrollContainer}>
      <Rows spacing="2u">
        <TextInput
          value={qnumber}
          placeholder="Add question number..."
          onChange={(valueOrEvent: unknown) => {
            if (typeof valueOrEvent === "string") setQnumber(valueOrEvent);
          }}
        />
        <TextInput
          value={english}
          placeholder="Enter English text..."
          onChange={(valueOrEvent: unknown) => {
            if (typeof valueOrEvent === "string") setEnglish(valueOrEvent);
          }}
        />
        <TextInput
          value={spanish}
          placeholder="Enter Spanish text..."
          onChange={(valueOrEvent: unknown) => {
            if (typeof valueOrEvent === "string") setSpanish(valueOrEvent);
          }}
        />
        <TextInput
          value={gender}
          placeholder="Enter gender marker..."
          onChange={(valueOrEvent: unknown) => {
            if (typeof valueOrEvent === "string") setGender(valueOrEvent);
          }}
        />
        <Button variant="primary" onClick={() => addQuestion()}>
          {intl.formatMessage({
            defaultMessage: "Add question",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addBoxAroundText(questionFill, questionStroke, 0)}>
          {intl.formatMessage({
            defaultMessage: "Add question box",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => positionArrowRect()}>
          {intl.formatMessage({
            defaultMessage: "Position sentence starter arrow",
            description:
              "Creates a new arrow when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addTextElem(sentenceStarterFormatting, 1.75, 3)}>
          {intl.formatMessage({
            defaultMessage: "Add sentence starter on new row",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addTextElem(sentenceStarterFormatting, undefined, 3)}>
          {intl.formatMessage({
            defaultMessage: "Add sentence starter on existing row",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addBoxAroundText(sentenceStarterFill, responseStroke, 1)}>
          {intl.formatMessage({
            defaultMessage: "Add sentence starter box",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addTextElem(responseWordFormatting, 2, 2)}>
          {intl.formatMessage({
            defaultMessage: "Add response word on new row",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addTextElem(responseWordFormatting, undefined, 2)}>
          {intl.formatMessage({
            defaultMessage: "Add response word on existing row",
            description:
              "Creates a new text element when pressed",
          })}
        </Button>
        <Button variant="primary" onClick={() => addBoxAroundText(undefined, responseStroke, 1)}>
          {intl.formatMessage({
            defaultMessage: "Add response word box",
            description:
              "Creates a new rectangle when pressed",
          })}
        </Button>
      </Rows>
    </div>
  );
};
