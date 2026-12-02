// Tests for CropDialog: the cropper mounts only once its dialog is open, so an image that is
// already loaded (a stored photo the browser has cached) is measured in a box that has a size.

import { useLayoutEffect, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import CropDialog from "./CropDialog";

// react-easy-crop is third-party UI. It measures a cached image in its componentDidMount, a layout
// effect, so this stub records whether its dialog was open at that same moment.
const cropper = vi.hoisted(() => ({ openAtMount: [] }));

vi.mock("react-easy-crop", () => ({
  default: function FakeCropper() {
    const ref = useRef(null);
    useLayoutEffect(() => {
      cropper.openAtMount.push(ref.current.closest("dialog").open);
    }, []);
    return <div ref={ref} />;
  },
}));

describe("CropDialog", () => {
  it("mounts the cropper only once its dialog is open", async () => {
    cropper.openAtMount = [];

    render(
      <CropDialog
        image={{
          src: "https://example.com/photo.jpg",
          width: 800,
          height: 1000,
        }}
        initialCrop={{ x: 0, y: 0, width: 800, height: 1000 }}
        frame={{ aspect: 4 / 5, title: "Crop photo", note: "Drag and zoom." }}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("dialog", { name: "Crop photo" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(cropper.openAtMount).toEqual([true]));
  });
});
