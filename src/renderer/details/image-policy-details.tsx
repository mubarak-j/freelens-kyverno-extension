import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import {
  getAttestorType,
  getAutogenKinds,
  getImageMessage,
  getImageState,
  getValidationActions,
  type ImagePolicyObject,
  isAdmission,
  isBackground,
} from "../api/image-policy";
import { ImageValidatingPolicy } from "../api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import { NamespacedImageValidatingPolicy } from "../api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policy-details.module.scss";

const { observer } = MobxReact;

const {
  Component: { DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow },
} = Renderer;

const yesNo = (value: boolean) => (value ? "Yes" : "No");

function ImagePolicyDetails({ object }: { object: ImagePolicyObject }) {
  const message = getImageMessage(object);
  const conditions = object.status?.conditionStatus?.conditions ?? [];
  const references = object.spec.matchImageReferences ?? [];
  const autogenKinds = getAutogenKinds(object);

  return (
    <div className={styles.details}>
      <DrawerTitle>Kyverno</DrawerTitle>
      <DrawerItem name="State">
        <PolicyState state={getImageState(object)} />
      </DrawerItem>
      <DrawerItem name="Message" hidden={!message}>
        {message}
      </DrawerItem>
      <DrawerItem name="API">policies.kyverno.io/v1</DrawerItem>
      <DrawerItem name="Actions">{getValidationActions(object).join(", ")}</DrawerItem>
      <DrawerItem name="Failure policy">{object.spec.failurePolicy ?? "Fail"}</DrawerItem>
      <DrawerItem name="Background">{yesNo(isBackground(object))}</DrawerItem>
      <DrawerItem name="Admission">{yesNo(isAdmission(object))}</DrawerItem>
      <DrawerItem name="Images" hidden={references.length === 0}>
        <div className={styles.lines}>
          {references.map((reference, index) => (
            // The references have no key of their own, and their order is the order of the spec.
            <span key={index}>{reference.glob ?? reference.expression}</span>
          ))}
        </div>
      </DrawerItem>
      <DrawerItem name="Generated for" hidden={autogenKinds.length === 0}>
        {autogenKinds.join(", ")}
      </DrawerItem>

      {conditions.length > 0 && (
        <>
          <DrawerTitle>Conditions</DrawerTitle>
          {/* A scrollable table is a flex item of the drawer through `display: contents`, and shrinks to no height. */}
          <Table className={styles.rules} scrollable={false}>
            <TableHead>
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Message</TableCell>
            </TableHead>
            {conditions.map((condition) => (
              <TableRow key={condition.type}>
                <TableCell>{condition.type}</TableCell>
                <TableCell>{condition.status}</TableCell>
                <TableCell>{condition.reason}</TableCell>
                <TableCell>{condition.message || "N/A"}</TableCell>
              </TableRow>
            ))}
          </Table>
        </>
      )}

      <DrawerTitle>Attestors</DrawerTitle>
      <Table className={styles.rules} scrollable={false}>
        <TableHead>
          <TableCell>Name</TableCell>
          <TableCell>Type</TableCell>
        </TableHead>
        {object.spec.attestors.map((attestor) => (
          <TableRow key={attestor.name}>
            <TableCell>{attestor.name}</TableCell>
            <TableCell>{getAttestorType(attestor)}</TableCell>
          </TableRow>
        ))}
      </Table>

      <DrawerTitle>Validations</DrawerTitle>
      <Table className={styles.rules} scrollable={false}>
        <TableHead>
          <TableCell>Message</TableCell>
          <TableCell>Expression</TableCell>
        </TableHead>
        {object.spec.validations.map((validation, index) => (
          <TableRow key={index}>
            <TableCell>{validation.message ?? validation.messageExpression ?? "N/A"}</TableCell>
            <TableCell>{validation.expression}</TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}

export const ImageValidatingPolicyDetails = observer(
  ({ object }: Renderer.Component.KubeObjectDetailsProps<ImageValidatingPolicy>) => (
    <ImagePolicyDetails object={object} />
  ),
);

export const NamespacedImageValidatingPolicyDetails = observer(
  ({ object }: Renderer.Component.KubeObjectDetailsProps<NamespacedImageValidatingPolicy>) => (
    <ImagePolicyDetails object={object} />
  ),
);
