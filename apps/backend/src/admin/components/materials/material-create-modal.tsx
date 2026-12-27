import {
  Button,
  FocusModal,
  Heading,
  Hint,
  Input,
  ProgressTabs,
  Text,
  Textarea,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useEffect, useMemo, useState } from "react";
import { cleanName } from "../../hooks/api/categories";
import { useCreateMaterial } from "../../hooks/api/materials";
import { CategoryPicker } from "../categories/category-picker";
import { Field } from "../categories/field";
import { ImageUpload } from "./image-upload";
import { toNumber } from "./number-input";
import { createSpecRows, isFilled, validateSpecs } from "./specs";
import { SpecsTable } from "./specs-table";
import { createVariantRow, validateVariants } from "./variants";
import { VariantsTable } from "./variants-table";

const STEPS = ["details", "specs", "category", "variants"] as const;
const LABELS = ["Дэлгэрэнгүй", "Үзүүлэлтүүд", "Ангилал", "Хувилбарууд"];

type Step = (typeof STEPS)[number];
type Errors = Record<string, string>;

const createForm = () => ({
  title: "",
  description: "",
  image: undefined as File | undefined,
  specs: createSpecRows(),
  categoryId: undefined as string | undefined,
  variants: [createVariantRow()],
});

type Form = ReturnType<typeof createForm>;

const validateDetails = ({ title }: Form): Errors =>
  cleanName(title) ? {} : { title: "Барааны нэрээ бичнэ үү." };

export const MaterialCreateModal = () => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("details");
  const [form, setForm] = useState(createForm);
  const [errors, setErrors] = useState<Errors>({});
  const [isDirty, setIsDirty] = useState(false);
  const { mutateAsync, isPending } = useCreateMaterial();
  const prompt = usePrompt();

  const stepIndex = STEPS.indexOf(step);
  const imageUrl = useMemo(
    () => (form.image ? URL.createObjectURL(form.image) : undefined),
    [form.image]
  );

  useEffect(
    () => () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    },
    [imageUrl]
  );

  const update = (patch: Partial<Form>) => {
    setForm((form) => ({ ...form, ...patch }));
    setErrors({});
    setIsDirty(true);
  };

  const reset = () => {
    setForm(createForm());
    setErrors({});
    setStep("details");
    setIsDirty(false);
  };

  const handleOpenChange = async (open: boolean) => {
    if (isPending) {
      return;
    }

    if (!open && isDirty) {
      // Wait, or the Esc press that got here also dismisses the question
      await new Promise((resolve) => setTimeout(resolve));

      const isConfirmed = await prompt({
        title: "Хадгалахгүй гарах уу?",
        description: "Бичсэн мэдээлэл тань устана.",
        confirmText: "Гарах",
        cancelText: "Үргэлжлүүлэн бөглөх",
      });

      if (!isConfirmed) {
        return;
      }
    }

    reset();
    setOpen(open);
  };

  /** Stops at the first earlier step that has something to correct. */
  const goTo = (target: Step) => {
    const checks: [Step, (form: Form) => Errors][] = [
      ["details", validateDetails],
      ["specs", ({ specs }) => validateSpecs(specs)],
    ];

    for (const [step, validate] of checks) {
      if (step === target) {
        break;
      }

      const errors = validate(form);

      if (Object.keys(errors).length) {
        setErrors(errors);
        setStep(step);
        return;
      }
    }

    setErrors({});
    setStep(target);
  };

  const handleSave = async (publish: boolean) => {
    const errors = validateVariants(form.variants);

    if (Object.keys(errors).length) {
      setErrors(errors);
      return;
    }

    try {
      const { product } = await mutateAsync({
        title: form.title,
        category_ids: form.categoryId ? [form.categoryId] : [],
        description: form.description,
        image: form.image,
        publish,
        specs: form.specs
          .filter(isFilled)
          .map(({ name, value }) => ({ name: cleanName(name), value })),
        variants: form.variants.map(({ name, price, stock, sku }) => ({
          name,
          price: toNumber(price),
          stock: toNumber(stock),
          sku: sku.trim() || undefined,
        })),
      });

      setOpen(false);
      reset();
      toast.success(
        publish
          ? `«${product.title}» дэлгүүрт гарлаа`
          : `«${product.title}» ноорогт хадгалагдлаа`
      );
    } catch (e) {
      setErrors({ save: (e as Error).message });
    }
  };

  const getStatus = (index: number) => {
    if (index === stepIndex) {
      return "in-progress";
    }

    return index < stepIndex ? "completed" : "not-started";
  };

  return (
    <FocusModal open={open} onOpenChange={handleOpenChange}>
      <FocusModal.Trigger asChild>
        <Button size="small" variant="secondary">
          Үүсгэх
        </Button>
      </FocusModal.Trigger>
      <FocusModal.Content>
        <FocusModal.Title asChild>
          <span className="sr-only">Бараа нэмэх</span>
        </FocusModal.Title>
        <FocusModal.Description asChild>
          <span className="sr-only">
            Барааны мэдээлэл, үзүүлэлт, ангилал, хувилбарыг дөрвөн алхмаар оруулна.
          </span>
        </FocusModal.Description>
        <ProgressTabs
          value={step}
          onValueChange={(step) => goTo(step as Step)}
          className="flex h-full flex-col overflow-hidden"
        >
          <FocusModal.Header>
            <div className="-my-2 w-full border-l">
              <ProgressTabs.List className="flex w-full items-center">
                {STEPS.map((value, index) => (
                  <ProgressTabs.Trigger
                    key={value}
                    value={value}
                    status={getStatus(index)}
                  >
                    {LABELS[index]}
                  </ProgressTabs.Trigger>
                ))}
              </ProgressTabs.List>
            </div>
          </FocusModal.Header>
          <FocusModal.Body className="flex-1 overflow-y-auto">
            <div className="mx-auto flex w-full max-w-[760px] flex-col px-4 py-12">
              <ProgressTabs.Content
                value="details"
                className="flex flex-col gap-y-8"
              >
                <Heading>Ерөнхий</Heading>
                <Field
                  id="material-title"
                  label="Бүтээгдэхүүний нэр"
                  error={errors.title}
                >
                  <Input
                    id="material-title"
                    autoFocus
                    placeholder="Плитаны цавуу"
                    value={form.title}
                    onChange={(e) => update({ title: e.target.value })}
                  />
                </Field>
                <Field id="material-description" label="Тайлбар" optional>
                  <Textarea
                    id="material-description"
                    placeholder="Дотор хананд плита наах зориулалттай хуурай хольц."
                    value={form.description}
                    onChange={(e) => update({ description: e.target.value })}
                  />
                </Field>
                <Field label="Зураг" optional>
                  <ImageUpload
                    image={form.image}
                    imageUrl={imageUrl}
                    onChange={(image) => update({ image })}
                  />
                </Field>
              </ProgressTabs.Content>

              <ProgressTabs.Content
                value="specs"
                className="flex flex-col gap-y-6"
              >
                <div>
                  <Heading>Үзүүлэлтүүд</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    Заавал биш. Хоосон үлдээсэн нь дэлгүүрт харагдахгүй.
                  </Text>
                </div>
                <SpecsTable
                  rows={form.specs}
                  errors={errors}
                  onChange={(specs) => update({ specs })}
                />
              </ProgressTabs.Content>

              <ProgressTabs.Content
                value="category"
                className="flex flex-col gap-y-8"
              >
                <Heading>Ангилал нэмэх</Heading>
                <CategoryPicker
                  value={form.categoryId}
                  onChange={(categoryId) => update({ categoryId })}
                />
              </ProgressTabs.Content>

              <ProgressTabs.Content
                value="variants"
                className="flex flex-col gap-y-6"
              >
                <div>
                  <Heading>Ямар төрөл, ямар үнээр зарах вэ?</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    Нэг мөр нь дэлгүүрт зарагдах нэг төрөл. Ганц төрөлтэй бол
                    нэг мөр бөглөхөд хангалттай.
                  </Text>
                </div>
                <VariantsTable
                  rows={form.variants}
                  errors={errors}
                  onChange={(variants) => update({ variants })}
                />
                {errors.save && <Hint variant="error">{errors.save}</Hint>}
              </ProgressTabs.Content>
            </div>
          </FocusModal.Body>
          <FocusModal.Footer>
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={isPending}
              onClick={() =>
                stepIndex
                  ? goTo(STEPS[stepIndex - 1])
                  : handleOpenChange(false)
              }
            >
              {stepIndex ? "Буцах" : "Цуцлах"}
            </Button>
            {step === "variants" ? (
              <>
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleSave(false)}
                >
                  Ноорог болгон хадгалах
                </Button>
                <Button
                  type="button"
                  size="small"
                  isLoading={isPending}
                  onClick={() => handleSave(true)}
                >
                  Нийтлэх
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="small"
                onClick={() => goTo(STEPS[stepIndex + 1])}
              >
                {step === "specs" && !form.specs.some(isFilled)
                  ? "Алгасах"
                  : "Үргэлжлүүлэх"}
              </Button>
            )}
          </FocusModal.Footer>
        </ProgressTabs>
      </FocusModal.Content>
    </FocusModal>
  );
};
